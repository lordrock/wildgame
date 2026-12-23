import { createHmac } from 'crypto';
import type { Request } from 'express';
import { env } from '../config/env';
import { AdClick, AdImpression, Stage, STAGES } from '../models';
import type { ServeClaims } from './serveToken';

const IMPRESSION_WINDOW_MS = 30 * 60_000;
const CLICK_WINDOW_MS = 10 * 60_000;
const MIN_CLICK_DELAY_MS = 800;
const MIN_VIEWABLE_DELAY_MS = 1000;
const MAX_CLICKS_PER_IP_PER_MINUTE = 20;
const BOT_UA = /bot|crawl|spider|headless|curl|wget|python|httpclient|phantom|selenium|puppeteer|playwright/i;

// Raw IP addresses are never stored.
const hash = (value: string) => createHmac('sha256', env.AD_TOKEN_SECRET).update(value).digest('hex').slice(0, 32);

export const isBot = (req: Request) => !req.get('user-agent') || BOT_UA.test(req.get('user-agent')!);
const visitorHash = (req: Request, visitorId: string) => hash(`${req.ip}|${req.get('user-agent')}|${visitorId}`);
const isDuplicateKey = (e: unknown) => (e as { code?: number }).code === 11000;

export async function recordImpression(req: Request, claims: ServeClaims, stage: Stage, visitorId: string) {
  if (isBot(req)) return false;
  if (stage === 'viewable' && Date.now() - claims.t < MIN_VIEWABLE_DELAY_MS) return false;

  const bucket = Math.floor(Date.now() / IMPRESSION_WINDOW_MS);
  const dedupeKey = `${visitorHash(req, visitorId)}:${claims.c}:${claims.p}:${bucket}`;
  const write = () =>
    AdImpression.updateOne(
      { dedupeKey },
      {
        $setOnInsert: { campaignId: claims.c, placementId: claims.p },
        $max: { viewabilityRank: STAGES.indexOf(stage) + 1 },
      },
      { upsert: true }
    );
  try {
    await write();
  } catch (e) {
    if (!isDuplicateKey(e)) throw e;
    await write(); // two stages raced on the insert; the document exists now
  }
  return true;
}

export async function recordClick(req: Request, claims: ServeClaims, visitorId: string) {
  const ipHash = hash(req.ip ?? '');
  const base = { campaignId: claims.c, placementId: claims.p, ipHash };
  const recent = await AdClick.countDocuments({ ipHash, timestamp: { $gt: new Date(Date.now() - 60_000) } });

  if (isBot(req) || Date.now() - claims.t < MIN_CLICK_DELAY_MS || recent >= MAX_CLICKS_PER_IP_PER_MINUTE) {
    return AdClick.create({ ...base, validationStatus: 'suspicious' });
  }
  const validKey = `${visitorHash(req, visitorId)}:${claims.c}:${Math.floor(Date.now() / CLICK_WINDOW_MS)}`;
  try {
    return await AdClick.create({ ...base, validationStatus: 'valid', validKey });
  } catch (e) {
    if (!isDuplicateKey(e)) throw e;
    return AdClick.create({ ...base, validationStatus: 'duplicate' });
  }
}
