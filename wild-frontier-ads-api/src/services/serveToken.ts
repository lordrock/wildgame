import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface ServeClaims {
  c: string; // campaignId
  p: string; // placementId
  t: number; // issued at, ms
}

// Proves that a click or impression refers to an ad this API really served.
export const signServeToken = (c: string, p: string) =>
  jwt.sign({ c, p, t: Date.now() }, env.AD_TOKEN_SECRET, { expiresIn: '2h' });

export function readServeToken(token: string): ServeClaims | null {
  try {
    return jwt.verify(token, env.AD_TOKEN_SECRET, { algorithms: ['HS256'] }) as ServeClaims;
  } catch {
    return null;
  }
}
