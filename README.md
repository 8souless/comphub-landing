# CompHub landing (Embers Foundry motion)

Two-state cinematic landing page. One wheel tick, swipe or key press switches between the hero and section 2, with a camera-move clip scrubbed from a frame cache. See `docs/` for the spec, decisions, plan and contracts.

## Run locally
```
npm install
npm run dev
```

## Test
```
npm test
npm run test:e2e
```

## Art
The page runs on placeholders in `public/assets/_placeholder/`. Put the real files from `docs/ART-BRIEF.md` in `public/assets/` and they are picked up automatically.

## Live card
Set `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` and `TWITCH_CHANNELS` in the Vercel dashboard. Without them the card still renders and links to the channel.
