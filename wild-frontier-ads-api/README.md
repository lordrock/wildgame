# Wild Frontier Ads API

Express 5 + TypeScript + MongoDB backend for Wild Frontier's direct advertising (PRD amendment 1.2).
Companion repos: `wild-frontier-ads-admin` (dashboard) and `wild-frontier-ads-client` (game side).

## Setup

Needs Node 20.19+ (22 recommended) and MongoDB.

```bash
npm install
cp .env.example .env    # set MONGODB_URI, JWT_SECRET, AD_TOKEN_SECRET, SEED_ADMIN_*
npm run seed            # creates the first admin
npm run dev             # http://localhost:4000
```

Production: `npm run build && npm start`.

## Tests

```bash
npx vitest run tests/unit.test.ts                                   # no database needed
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/wf_ads_test npm test     # everything
```

The integration tests **drop** the database named in `TEST_MONGODB_URI`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/ads/active?location=menu\|mission_select\|gameplay` | Rotation interval and each position's queue |
| GET | `/api/ads/placements` | Position list |
| POST | `/api/ads/impression` | `{token, visitorId, stage}` |
| POST | `/api/ads/click` | Form post; records, then 303 to the destination |
| POST | `/api/auth/login`, `/api/auth/logout`; GET `/api/auth/me` | Session cookie |
| GET, POST | `/api/admin/ads` | List, create |
| GET, PATCH, DELETE | `/api/admin/ads/:id` | Read, edit, soft delete |
| PATCH | `/api/admin/ads/:id/status` | Activate or deactivate |
| GET, PATCH | `/api/admin/placements[/:id]` | Position configuration |
| GET, PATCH | `/api/admin/settings` | Rotation interval (10 to 3600 s) |
| POST | `/api/admin/uploads` | Image upload, field `image`, 2 MB |
| GET | `/api/admin/analytics?from=&to=` | Totals, by campaign, position and day (default 30 days) |

## How counting works

- **Impression:** one per player, campaign and position in each 30 minute window. Viewable means at least half the ad visible for 1 second.
- **Click:** `valid`, `duplicate` (same player and campaign within 10 minutes) or `suspicious` (bot user agent, under 800 ms after serving, or over 20 a minute from one IP).
- **CTR:** valid clicks divided by viewable impressions.
- Windows are fixed clock buckets, so two events either side of a boundary both count.
- These checks reduce casual abuse. They are not proof against a determined script, so audit before billing per click.
- Clicks are recorded interactions, not verified advertiser conversions.

## Deployment notes

- Set `TRUST_PROXY` to the number of proxies in front of the API, or rate limits and fraud checks see the proxy's IP.
- Uploads are written to `UPLOAD_DIR`. Use a persistent volume, or swap `services/upload.ts` for object storage.
- If the game sends a Content-Security-Policy, allow this API in `connect-src`, `img-src` and `form-action`. Chrome also applies `form-action` to the redirect, so include the advertiser hosts or `https:`.
- Raw IP addresses are not stored, only keyed hashes.
