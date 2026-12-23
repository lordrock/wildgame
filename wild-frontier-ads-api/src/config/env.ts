import 'dotenv/config';
import { z } from 'zod';

const list = z
  .string()
  .default('')
  .transform((v) => v.split(',').map((s) => {
    const value = s.trim().replace(/\u00a0/g, ' ');
    const markdown = value.match(/\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
    const embedded = value.match(/https?:\/\/[^\s)\]>]+/i)?.[0];
    return (markdown?.[1] ?? embedded ?? value).trim().replace(/\/$/, '');
  }).filter(Boolean));

const urlValue = z.string().transform((value, ctx) => {
  const trimmed = value.trim().replace(/\u00a0/g, ' ');
  const markdown = trimmed.match(/\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
  const embedded = trimmed.match(/https?:\/\/[^\s)\]>]+/i)?.[0];
  const result = markdown?.[1] ?? embedded ?? trimmed;
  try { new URL(result); return result; }
  catch { ctx.addIssue({ code: 'custom', message: 'Must be a valid URL' }); return z.NEVER; }
});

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
  // Backwards-compatible aliases for Render deployments that used an older name.
  ADS_URLS: list,
  ADS_URL: list,
  AD_URL: list,
  DEFAULT_AD_IMAGE_URL: urlValue.default('https://placehold.co/600x400/png'),
  UPLOAD_DIR: z.string().default('uploads'),
  // UTC is location-neutral and produces one consistent day boundary worldwide.
  ANALYTICS_TIMEZONE: z.string().default('UTC'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

const parsed = schema.parse(process.env);

// DEFAULT_AD_URLS is canonical. The aliases prevent a deployment typo from
// silently leaving old starter links in MongoDB.
export const env = {
  ...parsed,
  DEFAULT_AD_URLS: parsed.DEFAULT_AD_URLS.length
    ? parsed.DEFAULT_AD_URLS
    : parsed.ADS_URLS.length
      ? parsed.ADS_URLS
      : parsed.ADS_URL.length
        ? parsed.ADS_URL
        : parsed.AD_URL,
};
