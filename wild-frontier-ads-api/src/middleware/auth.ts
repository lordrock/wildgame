import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AdminUser, Role } from '../models';

export const COOKIE = 'wf_admin';

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const { sub } = jwt.verify(req.cookies?.[COOKIE], env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string };
    // Looked up every time so removed users and role changes apply immediately.
    const user = await AdminUser.findById(sub).lean();
    if (!user) return void res.status(401).json({ error: 'Not signed in' });
    res.locals.user = { email: user.email, role: user.role as Role };
    next();
  } catch {
    res.status(401).json({ error: 'Not signed in' });
  }
};

// Viewers can read; only admins can change anything.
export const requireAdminForWrites: RequestHandler = (req, res, next) => {
  if (req.method === 'GET' || res.locals.user?.role === 'admin') return next();
  res.status(403).json({ error: 'Your account is read-only' });
};

// CSRF defence in depth on top of SameSite cookies.
export const checkOrigin: RequestHandler = (req, res, next) => {
  const origin = req.get('origin');
  if (req.method === 'GET' || !origin || env.ADMIN_ORIGINS.includes(origin)) return next();
  res.status(403).json({ error: 'Origin not allowed' });
};
