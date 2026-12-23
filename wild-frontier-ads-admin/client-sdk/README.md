# Wild Frontier Ads Client

Drop-in browser module showing Wild Frontier's two ad positions. Framework-free TypeScript.

## Run the demo

Start `wild-frontier-ads-api` (keep `GAME_ORIGINS=http://localhost:5173`), then:

```bash
npm install
npm run demo     # http://localhost:5173
npm test
```

## Add it to the game

```bash
npm install ../wild-frontier-ads-client
```

```ts
import { createWildFrontierAds } from 'wild-frontier-ads-client';
import 'wild-frontier-ads-client/ads.css';

const ads = createWildFrontierAds({
  apiUrl: 'https://ads-api.example.com',
  slots: { 'position-01': leftSlot, 'position-02': rightSlot },
});

ads.setScreen('menu');          // then 'mission_select', 'gameplay', or null to hide
ads.destroy();                  // when the game unmounts
```

## Rules for the game's layout

- Give each slot a fixed size **outside** the play canvas and away from touch controls (see `demo/demo.css`). A fixed size stops the layout shifting when an ad appears or the API is down.
- Do not draw overlays on top of the slots. Viewability detection cannot see that they are covered.
- In gameplay, ads cannot be activated by keyboard, and clicks are ignored while pointer lock is on. The player can click after releasing the pointer (for example when paused).
- If the game handles input on `window` in the capture phase, ignore events whose target is inside `.wf-ad`.
- A game not running in a browser (native engine) cannot use this module; call the same API from the engine.
