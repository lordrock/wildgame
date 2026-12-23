# Wild Frontier Advertising Manager

Next.js 16 (App Router) dashboard for `wild-frontier-ads-api`. Needs Node 20.9+. (14.x has unpatched critical advisories, so it is not used.)

## Setup

```bash
npm install
cp .env.example .env.local   # ADS_API_URL
npm run dev                  # http://localhost:3000
```

Sign in with the account created by `npm run seed` in the API repo. The API's `ADMIN_ORIGINS` must contain this dashboard's origin.

`/api/*` is proxied to the API so the session cookie stays same-origin. `ADS_API_URL` is read at build time, so rebuild after changing it.

## Pages

- **Analytics:** totals, CTR, by campaign, by position, over time.
- **Campaigns:** create, edit, delete, upload image, schedule, activate, live preview.
- **Positions:** enable, choose which screens show it, pick the campaign shown first.
- **Settings:** rotation interval.

Dates are entered in your browser's local time and stored as UTC.
