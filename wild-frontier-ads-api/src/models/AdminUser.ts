import { Schema, model } from 'mongoose';

export const ROLES = ['admin', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

const schema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ROLES, default: 'admin' },
  },
  { timestamps: true }
);

export const AdminUser = model('AdminUser', schema);
