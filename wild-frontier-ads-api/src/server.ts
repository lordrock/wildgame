import { createApp } from './app';
import { connectDb } from './config/db';
import { env } from './config/env';

async function main() {
  await connectDb(env.MONGODB_URI);
  createApp().listen(env.PORT, () => console.log(`Ads API listening on :${env.PORT}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
