// Creates (or resets the password of) a dashboard user. SEED_ADMIN_ROLE=viewer makes a read-only one.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb } from '../src/config/db';
import { env } from '../src/config/env';
import { AdminUser } from '../src/models';

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const role = process.env.SEED_ADMIN_ROLE === 'viewer' ? 'viewer' : 'admin';
  if (!email || !password || password.length < 12) {
    throw new Error('Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of at least 12 characters');
  }
  await connectDb(env.MONGODB_URI);
  await AdminUser.updateOne({ email }, { passwordHash: await bcrypt.hash(password, 12), role }, { upsert: true });
  console.log(`Ready: ${email} (${role})`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
