import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { COOKIE, requireAuth } from '../middleware/auth';
import { AdminUser } from '../models';

export const authRouter = Router();

const HOURS_8 = 8 * 60 * 60 * 1000;
const cookie = { httpOnly: true, sameSite: 'lax' as const, secure: env.NODE_ENV === 'production', path: '/' };
// Compared against when the email is unknown, so timing does not reveal which accounts exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true });

authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string().max(200) }).parse(req.body);
  const user = await AdminUser.findOne({ email: email.toLowerCase() });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return void res.status(401).json({ error: 'Wrong email or password' });
  const session = jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie(COOKIE, session, { ...cookie, maxAge: HOURS_8 }).json({ email: user.email, role: user.role });
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE, cookie).status(204).end();
});

authRouter.get('/me', requireAuth, (_req, res) => {
  res.json(res.locals.user);
});
