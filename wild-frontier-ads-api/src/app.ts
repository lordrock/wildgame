import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { checkOrigin, requireAdminForWrites, requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/error';
import { adminAdsRouter } from './routes/adminAds';
import { adminConfigRouter } from './routes/adminConfig';
import { adsRouter } from './routes/ads';
import { authRouter } from './routes/auth';

export function createApp() {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());

  app.get('/health', (_req, res) => void res.json({ ok: true }));
  app.use('/uploads', express.static(env.UPLOAD_DIR, { maxAge: '7d', immutable: true, index: false }));

  app.use('/api/ads', cors({ origin: env.GAME_ORIGINS }), adsRouter);

  app.use('/api/auth', checkOrigin, authRouter);
  const admin = express.Router();
  admin.use(checkOrigin, requireAuth, requireAdminForWrites);
  admin.use('/ads', adminAdsRouter);
  admin.use('/', adminConfigRouter);
  app.use('/api/admin', admin);

  app.use((_req, res) => void res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
