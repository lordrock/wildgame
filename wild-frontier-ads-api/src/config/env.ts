import 'dotenv/config';
import { z } from 'zod';

const list = z
  .string()
  .default('')
  .transform((v) => v.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean));

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  AD_TOKEN_SECRET: z.string().min(32),
  PUBLIC_URL: z.string().url().default('http://localhost:4000'),
  GAME_ORIGINS: list,
  ADMIN_ORIGINS: list,
  ALLOWED_DESTINATION_HOSTS: list,
  // Comma-separated starter destination URLs created on first API startup.
  DEFAULT_AD_URLS: list,
  DEFAULT_AD_IMAGE_URL: z.string().url().default('https://placehold.co/600x400/png'),
  UPLOAD_DIR: z.string().default('uploads'),
  // UTC is location-neutral and produces one consistent day boundary worldwide.
  ANALYTICS_TIMEZONE: z.string().default('UTC'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export const env = schema.parse(process.env);
