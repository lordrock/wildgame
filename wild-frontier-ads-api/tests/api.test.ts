// Integration tests against a real MongoDB. Set TEST_MONGODB_URI to a throwaway database.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/wf_ads_test';
process.env.JWT_SECRET = 'j'.repeat(40);
process.env.AD_TOKEN_SECRET = 'a'.repeat(40);
process.env.ADMIN_ORIGINS = 'http://localhost:3000';
process.env.GAME_ORIGINS = 'http://localhost:5173';
process.env.UPLOAD_DIR = '/tmp/wf-test-uploads';

const UA = 'Mozilla/5.0 (Windows NT 10.0) Chrome/130';

describe('ads API', () => {
  let app: import('express').Express;
  let admin: ReturnType<typeof request.agent>;
  let campaignId: string;

  const campaign = (extra: object = {}) => ({
    title: 'Acme Boots',
    description: 'Boots built for the frontier',
    imageUrl: 'https://cdn.example.com/boots.png',
    destinationUrl: 'https://example.com/boots',
    status: 'active',
    startDate: new Date(Date.now() - 60_000).toISOString(),
    positions: ['position-01'],
    ...extra,
  });
  const served = async (position = 0) =>
    (await request(app).get('/api/ads/active?location=menu')).body.placements[position].ads;
  const click = (token: string, visitorId = 'v1') =>
    request(app).post('/api/ads/click').set('User-Agent', UA).type('form').send({ token, visitorId });
  const stats = async () => (await admin.get('/api/admin/analytics')).body;
  // Tokens enforce a minimum age, so move the clock instead of sleeping.
  const later = () => vi.spyOn(Date, 'now').mockReturnValue(new Date().getTime() + 5000);

  beforeAll(async () => {
    const { connectDb } = await import('../src/config/db');
    const { createApp } = await import('../src/app');
    const { AdminUser } = await import('../src/models');
    await mongoose.connect(process.env.MONGODB_URI!);
    await mongoose.connection.dropDatabase();
    await connectDb(process.env.MONGODB_URI!);
    for (const role of ['admin', 'viewer'] as const) {
      await AdminUser.create({ email: `${role}@wf.test`, role, passwordHash: await bcrypt.hash('correct-horse-battery', 4) });
    }
    app = createApp();
    admin = request.agent(app);
    await admin.post('/api/auth/login').send({ email: 'admin@wf.test', password: 'correct-horse-battery' }).expect(200);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await mongoose.disconnect();
  });

  it('protects admin routes and keeps viewers read-only', async () => {
    await request(app).get('/api/admin/ads').expect(401);
    const viewer = request.agent(app);
    await viewer.post('/api/auth/login').send({ email: 'viewer@wf.test', password: 'correct-horse-battery' }).expect(200);
    await viewer.get('/api/admin/ads').expect(200);
    await viewer.post('/api/admin/ads').send(campaign()).expect(403);
    await admin.post('/api/admin/ads').set('Origin', 'https://evil.example').send(campaign()).expect(403);
  });

  it('rejects unsafe destinations and bad dates', async () => {
    for (const destinationUrl of ['javascript:alert(1)', 'ftp://example.com', 'http://127.0.0.1/', 'http://localhost/', 'https://a:b@example.com']) {
      await admin.post('/api/admin/ads').send(campaign({ destinationUrl })).expect(400);
    }
    await admin.post('/api/admin/ads').send(campaign({ endDate: '2000-01-01' })).expect(400);
  });

  it('creates, edits and serves a different campaign in each position', async () => {
    const a = await admin.post('/api/admin/ads').send(campaign()).expect(201);
    campaignId = a.body.campaignId;
    await admin.post('/api/admin/ads').send(campaign({ title: 'Second', positions: ['position-02'] })).expect(201);
    await admin.patch(`/api/admin/ads/${campaignId}`).send({ title: 'Acme Trail Boots' }).expect(200);
    expect((await served(0))[0].title).toBe('Acme Trail Boots');
    expect((await served(1))[0].title).toBe('Second');
  });

  it('excludes expired, scheduled and disabled campaigns', async () => {
    await admin.post('/api/admin/ads').send(campaign({ title: 'Old', startDate: '2020-01-01', endDate: '2020-02-01' })).expect(201);
    await admin.post('/api/admin/ads').send(campaign({ title: 'Future', startDate: '2099-01-01' })).expect(201);
    await admin.post('/api/admin/ads').send(campaign({ title: 'Off', status: 'inactive' })).expect(201);
    expect((await served()).map((x: { title: string }) => x.title)).toEqual(['Acme Trail Boots']);
  });

  it('defaults to 60 seconds and lets an admin change it', async () => {
    expect((await request(app).get('/api/ads/active')).body.rotationIntervalSeconds).toBe(60);
    await admin.patch('/api/admin/settings').send({ rotationIntervalSeconds: 5 }).expect(400);
    await admin.patch('/api/admin/settings').send({ rotationIntervalSeconds: 45 }).expect(200);
    expect((await request(app).get('/api/ads/active')).body.rotationIntervalSeconds).toBe(45);
  });

  it('counts an impression once however often the ad is shown', async () => {
    const [ad] = await served();
    const clock = later();
    for (const stage of ['rendered', 'visible', 'viewable', 'viewable', 'rendered']) {
      await request(app).post('/api/ads/impression').set('User-Agent', UA).send({ token: ad.token, visitorId: 'v1', stage }).expect(202);
    }
    clock.mockRestore();
    const { totals } = await stats();
    expect(totals).toMatchObject({ impressions: 1, viewableImpressions: 1 });
  });

  it('records a click before redirecting, and flags duplicates and bots', async () => {
    const [ad] = await served();
    await click(ad.token, 'early').expect(303); // too fast: suspicious
    const clock = later();
    const res = await click(ad.token).expect(303);
    expect(res.headers.location).toBe('https://example.com/boots');
    await click(ad.token).expect(303); // duplicate
    await request(app).post('/api/ads/click').set('User-Agent', 'curl/8').type('form').send({ token: ad.token }).expect(303);
    clock.mockRestore();
    const { totals, byCampaign, byPlacement, overTime } = await stats();
    expect(totals).toMatchObject({ clicks: 1, recordedClicks: 4, ctr: 1 });
    expect(byCampaign[0].campaignId).toBe(campaignId);
    expect(byPlacement[0].placementId).toBe('position-01');
    expect(overTime).toHaveLength(1);
  });

  it('refuses forged tokens and clicks on disabled campaigns', async () => {
    await click('not.a.real-token').expect(410);
    const [ad] = await served();
    await admin.patch(`/api/admin/ads/${campaignId}/status`).send({ status: 'inactive' }).expect(200);
    await click(ad.token).expect(410);
  });

  it('accepts real images only', async () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);
    await admin.post('/api/admin/uploads').attach('image', png, 'a.png').expect(201);
    await admin.post('/api/admin/uploads').attach('image', Buffer.from('<svg onload=alert(1)></svg>'), 'a.png').expect(400);
  });

  it('soft-deletes campaigns and keeps their analytics', async () => {
    await admin.delete(`/api/admin/ads/${campaignId}`).expect(204);
    await admin.get(`/api/admin/ads/${campaignId}`).expect(404);
    expect((await stats()).byCampaign[0].title).toContain('(deleted)');
  });
});
