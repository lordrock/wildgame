// Checks that need no database.
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://unused';
process.env.JWT_SECRET = 'j'.repeat(40);
process.env.AD_TOKEN_SECRET = 'a'.repeat(40);
process.env.ADMIN_ORIGINS = 'http://localhost:3000';
process.env.GAME_ORIGINS = 'http://localhost:5173';
process.env.ALLOWED_DESTINATION_HOSTS = '';
process.env.UPLOAD_DIR = '/tmp/wf-unit-uploads';

describe('without a database', () => {
  let app: import('express').Express;
  beforeAll(async () => {
    app = (await import('../src/app')).createApp();
  });

  it('allows only public http(s) destinations', async () => {
    const { safeDestination } = await import('../src/services/destination');
    expect(safeDestination('https://example.com/a')).toBe('https://example.com/a');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', 'http://127.0.0.1', 'http://2130706433', 'http://[::1]', 'http://localhost', 'https://u:p@example.com', 'nope']) {
      expect(safeDestination(bad), bad).toBeNull();
    }
  });

  it('rejects tampered serve tokens', async () => {
    const { signServeToken, readServeToken } = await import('../src/services/serveToken');
    const token = signServeToken('cmp_1', 'position-01');
    expect(readServeToken(token)).toMatchObject({ c: 'cmp_1', p: 'position-01' });
    expect(readServeToken(`${token}x`)).toBeNull();
  });

  it('identifies images by content', async () => {
    const { saveImage } = await import('../src/services/upload');
    expect(await saveImage(Buffer.from('<svg onload=alert(1)></svg>'))).toBeNull();
    expect(await saveImage(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(16)]))).toMatch(/\.jpg$/);
  });

  it('guards admin routes and foreign origins', async () => {
    await request(app).get('/api/admin/ads').expect(401);
    await request(app).post('/api/admin/ads').set('Origin', 'https://evil.example').send({}).expect(403);
  });

  it('validates public requests', async () => {
    await request(app).post('/api/ads/impression').send({}).expect(400);
    await request(app).post('/api/ads/click').type('form').send({ token: 'forged-token-value' }).expect(410);
  });
});
