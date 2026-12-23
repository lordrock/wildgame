# Wild Frontier

Wild Frontier is a browser game with an integrated direct-advertising platform.
This repository contains the playable 2D canvas game, admin dashboard, and
Express/MongoDB advertising API.

## Structure

```text
wild-frontier-ads-admin/       Unified web app deployed to Netlify
  app/                          Game at / and dashboard at /admin
  components/GameSurface.tsx    Canvas game and ad integration
  client-sdk/                   Embedded ad SDK
wild-frontier-ads-api/          Express API deployed to Render
```

The public game is `/`. The admin login is `/admin` and is not linked from the
public game page.

## Game

- Start a mission from the menu.
- Move with WASD or arrow keys.
- Click or tap targets to shoot them.
- New targets appear after every successful shot.
- The mission runs for 60 seconds and ends with a final score.

Ads remain active during menu, mission selection, and gameplay.

## Advertising flow

Campaigns created in the dashboard are stored in MongoDB as `AdCampaign`
documents. The destination is stored in `destinationUrl`. The game requests
eligible campaigns from `/api/ads/active`, records viewability impressions, and
uses a `Click Here` button to record clicks before redirecting to the exact
saved URL.

Ad rotation defaults to 60 seconds and is configurable in the dashboard.

## Starter ads

The API can create starter campaigns on startup:

```env
DEFAULT_AD_URLS=https://advertiser-one.com,https://advertiser-two.com
DEFAULT_AD_IMAGE_URL=https://placehold.co/600x400/png
```

URLs are validated but preserved exactly for redirects. `ALLOWED_DESTINATION_HOSTS`
is only a security allowlist; it does not store ad URLs.

## Local development

Start the API:

```powershell
cd wild-frontier-ads-api
npm install
npm run dev
```

Start the web app in a second terminal:

```powershell
cd wild-frontier-ads-admin
npm install
npm run dev
```

Open `http://localhost:3000/` for the game or `http://localhost:3000/admin`
for the dashboard. The API requires a reachable MongoDB instance.

## Deployment

Deploy `wild-frontier-ads-admin` to Netlify. Its included `netlify.toml` uses
`npm run build`. Set this Netlify variable:

```env
ADS_API_URL=https://your-api.onrender.com
```

Deploy `wild-frontier-ads-api` to Render with:

```text
Build command: npm ci && npm run build
Start command: npm start
```

Set `MONGODB_URI`, `JWT_SECRET`, `AD_TOKEN_SECRET`, `PUBLIC_URL`,
`GAME_ORIGINS`, `ADMIN_ORIGINS`, and the ad settings in Render. Use the Netlify
site URL for both CORS origins.

Never commit `.env` or `.env.local`. Rotate credentials shared outside the
deployment secret manager.
