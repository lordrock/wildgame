import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { AdCampaign, LOCATIONS, STAGES } from '../models';
import { activeAds, eligibleFilter } from '../services/eligibility';
import { readServeToken } from '../services/serveToken';
import { recordClick, recordImpression } from '../services/tracking';
import { starterDestination } from '../services/destination';

export const adsRouter = Router();

// Generous limit: many mobile players can share one carrier IP address.
adsRouter.use(rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: true, legacyHeaders: false }));

const location = z.enum(LOCATIONS).optional();
const token = z.string().min(10).max(1000);
const visitorId = z.string().max(64).default('');

adsRouter.get('/active', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(await activeAds(location.parse(req.query.location)));
});

adsRouter.get('/placements', async (_req, res) => {
  const { placements } = await activeAds();
  res.json(placements.map(({ placementId, displayLocations }) => ({ placementId, displayLocations })));
});

adsRouter.post('/impression', async (req, res) => {
  const body = z.object({ token, visitorId, stage: z.enum(STAGES) }).parse(req.body);
  const claims = readServeToken(body.token);
  if (!claims) return void res.status(400).json({ error: 'Invalid or expired ad token' });
  res.status(202).json({ counted: await recordImpression(req, claims, body.stage, body.visitorId) });
});

// Submitted by a real <form target="_blank">, so popup blockers leave it alone.
// The click is stored first and the destination comes from the database, never from the request.
adsRouter.post('/click', express.urlencoded({ extended: false, limit: '4kb' }), async (req, res) => {
  const body = z.object({ token, visitorId }).parse(req.body);
  const claims = readServeToken(body.token);
  const campaign = claims && (await AdCampaign.findOne({ campaignId: claims.c, ...eligibleFilter() }).lean());
  if (!claims || !campaign) {
    return void res.status(410).type('text').send('This promotion is no longer available. You can close this tab.');
  }
  // A tracking failure must not strand the player.
  await recordClick(req, claims, body.visitorId).catch((e) => console.error('click not recorded', e));
  res.set('Cache-Control', 'no-store').redirect(303, starterDestination(campaign.title, campaign.destinationUrl));
});
