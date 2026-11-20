# Putting the CompHub landing page online (Vercel)

This `site/` folder is an Astro + TypeScript project, deployed on Vercel with the `@astrojs/vercel` adapter.

- The page (`src/pages/index.astro`) is built to static HTML. Its components are in `src/components/`, its client scripts in `src/scripts/`, its copy in `src/i18n/` and its styles in `src/styles/` plus each component.
- One on-demand route, `src/pages/api/live.ts` (`export const prerender = false`), runs as a Vercel function at `/api/live`. It returns live Twitch status, the last broadcast and WZLabs tournaments as JSON. The logic is in `src/lib/live.ts`. Responses are cached for 60 s at Vercel's edge.
- `public/media/` holds the film, poster, map images, icons and the OG image. They are served from `/media/...`.
- `vercel.json`: cache headers (one week for `/media/*`, five minutes for `.js`/`.css`). The adapter adds its own long-lived cache header for the fingerprinted files in `/_astro/`.
- `astro.config.mjs`: the adapter, with a 15 s limit for the function.

`.vercelignore` keeps this file and `tests/` out of the upload.

## 1. Import the project

1. Put the project in a Git repository (GitHub, GitLab or Bitbucket) and push it.
2. On https://vercel.com, choose **Add New… → Project** and import that repository.
3. Set **Root Directory** to `site`. Framework preset: **Astro** (Vercel detects it). Keep the default build command (`npm run build`) and output settings.
4. Click **Deploy**. You get a `https://<name>.vercel.app` address.

Without Git, you can run `vercel` (the Vercel CLI) from inside `site/` instead.

Vercel builds with Node 24 (the adapter warns if your local Node is newer; that is fine).

## 2. Custom domain

In the project, open **Settings → Domains → Add**, enter your domain, and follow the DNS records Vercel shows you. HTTPS is set up automatically. Twitch needs HTTPS. The player's `parent` setting always uses the page's own domain, so it needs no changes.

## 3. Twitch keys (optional, for live status and the last broadcast)

Without keys, the page plays the live channel. When the channel is offline, viewers see Twitch's offline screen, and the status reads "see the player".

With keys, the page knows whether each channel is live. When a channel is offline, it plays that channel's last broadcast and labels it "Last broadcast".

1. Create the app yourself at https://dev.twitch.tv/console/apps → **Register Your Application**. Name: anything. OAuth redirect URL: `https://localhost`. Category: Website Integration. Client type: Confidential.
2. Copy the **Client ID**, then generate a **Client Secret**.
3. In Vercel, open **Settings → Environment Variables** and add:
   - `TWITCH_CLIENT_ID`: the Client ID
   - `TWITCH_CLIENT_SECRET`: the Client Secret
   - `TWITCH_CHANNELS`: the channel logins, comma-separated, e.g. `thelastsafe` (the default) or `thelastsafe,<wzlabs-channel>`. These also appear in the page's channel switcher.
4. Redeploy so the function picks up the variables (**Deployments → … → Redeploy**).

Never put these values in any file in this folder.

No keys, but you still want a replay when offline? Set `fallbackVod: '<video id>'` in `src/scripts/config.ts` (the digits from `twitch.tv/videos/<id>`).

**WZLabs' channel:** not confirmed yet. Once you know it, add it to `TWITCH_CHANNELS` or to `channels` in `src/scripts/config.ts`.

## 4. Tournaments (WZLabs)

`/api/live` reads WZLabs' public data on the server, because WZLabs doesn't allow browsers to call it directly. It returns:

- upcoming events, plus any event live right now
- the 6 most recent finished events, each with its winner and top 3 teams

Each card links to `https://wzlabs.it/tournament/<slug>`. Private events are skipped. Internal fields such as editors, sheet links and placeholder stream links are never passed on.

**The WZLabs API is undocumented and has no published terms.** Ask WZLabs for permission before relying on it (info@wzlabs.it). If they change or close it, the section quietly falls back to the "No tournaments posted yet" state.

## 5. Prize pools: `src/data/prizes.json`

WZLabs has no prize data, so prizes are entered by hand, keyed by the tournament's slug. The slug is the last part of its WZLabs link. The file starts as `{}`. Example:

```json
{
  "famefirepower-12-11-26": {
    "prizePool": 500,
    "currency": "EUR",
    "split": [
      { "place": 1, "amount": 300 },
      { "place": 2, "amount": 150 },
      { "place": 3, "amount": 50 }
    ],
    "freeEntry": true
  }
}
```

- An entry only shows when `"freeEntry": true`. All Warzone tournaments must be free to enter.
- List only events whose organiser confirms the prize was Activision-licensed.
- Events with a prize move to the top of their group.
- The file is bundled into the function at build time. Commit the change and push; Vercel rebuilds and redeploys automatically.

## 6. Replacing the map images

The Hajin, Rebirth Island and Zodiac bands over the film use real map screenshots stored in `public/media/maps/`. You've accepted the licence risk for now and plan to replace them.

All images and their names in the five languages are listed in one place: `CONFIG.maps` in `src/scripts/config.ts`. To swap an image:

1. Put the new file in `public/media/maps/` (WebP, at most about 1600 px wide).
   - Hajin and Zodiac: 16:9
   - Rebirth: square
2. Change its `img` path (`/media/maps/<file>`) in `CONFIG.maps`, and its `name` if needed.

You can add or remove entries. The strip adapts. `npm test` checks that every image exists and has a name in all five languages.

## Local development

```sh
cd site
npm install
npm run dev      # http://localhost:5180, serves the page and /api/live
```

To see Twitch data locally, set the three variables in your shell first. Other scripts:

- `npm run build`: production build (into `.vercel/output/`)
- `npm run preview`: not supported by the Vercel adapter; use `npm run dev`, or `vercel dev` from the Vercel CLI
- `npm run check`: Astro and TypeScript diagnostics
- `npm run lint` / `npm run format`: ESLint / Prettier
- `npm test`: Vitest unit tests (API response shaping, i18n key parity, config)

## Notes

- **Phones:** narrower than 760 px, the laptop shows a link card instead of the player, because Twitch's player needs at least 400×300.
- Without the `/api/live` function (any plain static host), the page still works. It shows the neutral live status and the example tournament cards.
