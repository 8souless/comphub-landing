# Live feed: upcoming tournaments + The Last Safe's Twitch (live, else last VOD)

Ticket: `../issues/07-twitch-live-or-last-vod.md`
Researched: 2026-11-19 (about 15:20 UTC). Twitch and Vercel/Netlify docs read directly; WZLabs probed with read-only `GET`s (no login, no forms). Builds on `tournament-history.md`.

## Recommendation (short)

**One small serverless function, `GET /api/live`, cached on the CDN for about a minute.** It holds the Twitch app token server-side, calls Helix Get Streams + Get Videos and the WZLabs list, and returns:

```json
{
  "upcoming": [{ "title": "...", "host": "...", "startAtUtc": "...", "teamSize": 3, "channel": "thelastsafe" }],
  "twitch": { "live": false, "channel": "thelastsafe", "vodId": "1234567890" },
  "fetchedAt": "2026-11-19T15:20:00Z"
}
```

Response header: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300, stale-if-error=86400` (Vercel caches function responses that carry `s-maxage`, optionally with `stale-while-revalidate` and `stale-if-error`: https://vercel.com/docs/caching/cdn-cache).

On the client, the Twitch embed's own `ONLINE` / `OFFLINE` events correct the live state between cache refreshes (https://dev.twitch.tv/docs/embed/video-and-clips/), so the minute of cache staleness is not visible in practice.

This needs **a host that runs functions** (Vercel Functions, Netlify Functions, or a Next.js route handler). A pure static Vite SPA on a static-only host cannot do it, because the VOD lookup needs a client secret and WZLabs sends no CORS headers (see `tournament-history.md`).

## Options compared

| | A. Function + short CDN cache (recommended) | B. Scheduled job writes a static JSON | C. EventSub (webhook) |
|---|---|---|---|
| Server needed | Yes, a serverless function | A scheduler + something that writes/deploys the file | Yes, a public HTTPS endpoint **on port 443** that answers a challenge and verifies HMAC signatures, plus somewhere to store state (https://dev.twitch.tv/docs/eventsub/handling-webhook-events/) |
| Freshness | ~`s-maxage` (60 s), and the embed's ONLINE/OFFLINE events fix live state instantly | Bounded by schedule. **Vercel Hobby crons run at most once per day, with ±59 min precision** (https://vercel.com/docs/cron-jobs/usage-and-pricing). Netlify scheduled functions are on all plans, shortest documented interval hourly, 30 s limit, and **don't run on Deploy Previews** (https://docs.netlify.com/build/functions/scheduled-functions/) | Live state is instant; still needs Get Videos for the VOD id and a WZLabs fetch |
| Cost | Hobby includes 1,000,000 function invocations/month (https://vercel.com/docs/plans/hobby); with a 60 s cache the origin runs roughly once a minute per CDN region, and the cache is segmented by region (https://vercel.com/docs/caching/cdn-cache) | Near zero | Near zero, but more moving parts |
| Complexity | Low: one file, two env vars | Medium: a file has to be written somewhere servable (a redeploy, Blob, etc.) | High: subscription management, signature checks, revocation handling, storage |

`stream.online` / `stream.offline` need **no broadcaster authorization** (https://dev.twitch.tv/docs/eventsub/reference/stream), so C is possible, but for a landing page it buys nothing over A + the embed events.

Native alternative checked: the embed's `channel` option plays live content only. Nothing in the docs says the player falls back to a VOD by itself when the channel is offline (https://dev.twitch.tv/docs/embed/video-and-clips/, https://dev.twitch.tv/docs/embed/everything/). The VOD id has to come from Helix.

## Twitch API facts the function relies on

- **App access token (client credentials):** `POST https://id.twitch.tv/oauth2/token` with `client_id`, `client_secret`, `grant_type=client_credentials`. Response has `access_token`, `expires_in`, `token_type`; the documented example `expires_in` is 5011271 s (about 58 days) and has no refresh token (https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/). The flow is for apps that "can securely store a client secret" (same page), so the secret stays in server env vars.
- **No refresh for app tokens:** "You cannot refresh app access tokens"; Twitch recommends apps "reactively respond to HTTP status code 401" (https://dev.twitch.tv/docs/authentication/refresh-tokens/). So: keep the token in memory, and on a 401 fetch a new one and retry once. Re-fetching a token on a cold start is fine.
- **Get Streams** (`GET https://api.twitch.tv/helix/streams?user_login=thelastsafe`) accepts an app token and returns only channels that are broadcasting, so **an empty `data` array means offline** (https://dev.twitch.tv/docs/api/reference/streams). The response includes `user_id`, which Get Videos needs.
- **Get Videos** (`GET https://api.twitch.tv/helix/videos?user_id=<id>&type=archive&sort=time&first=1`) accepts an app token. `type` can be `all`, `archive` (past broadcasts), `highlight`, `upload`; `sort` defaults to `time`; you must pass exactly one of `id`, `user_id`, `game_id` (https://dev.twitch.tv/docs/api/reference/videos). Headers are `Authorization: Bearer <token>` and `Client-Id` (same page). The `user_id` for `thelastsafe` never changes, so it can be hard-coded after one lookup, which saves a call while offline.
- Note: Get Videos' `data` "is always empty if the request comes from a region where videos aren't available" (same page). Pin the function to a normal region (e.g. EU) rather than assuming every edge works.
- **Rate limits:** token bucket per client id, with a separate bucket for app-token requests; default cost 1 point per request; 429 when empty; `Ratelimit-Limit` / `Ratelimit-Remaining` / `Ratelimit-Reset` on every response (https://dev.twitch.tv/docs/api/guide/). The docs give no fixed per-minute number in the text (800 appears only as an example header value). At ~2 calls per minute per region, this design is far below any plausible limit.

## Embed requirements

From https://dev.twitch.tv/docs/embed/ and https://dev.twitch.tv/docs/embed/video-and-clips/:

- **SSL:** "Domains that use Twitch embeds must use SSL certificates."
- **`parent`:** required; missing it gives a playback error. For iframes, one `parent` key per domain the site uses; for the JS embed, an array. **Every host must be listed:** production domain(s), `www.` variant, the `*.vercel.app` production alias, and each preview host.
  - Wildcards (`*.example.com`) are reported as **not accepted** and values must be bare domain names, no path. Source is the Twitch developer forum, not the docs, so treat as indicative: https://discuss.dev.twitch.tv/t/twitch-embedded-player-updates-in-2020/23956 . Practical consequence: build the `parent` list at runtime from `window.location.hostname` (plus the production domains). That covers every preview URL automatically.
  - **localhost:** forum answers say `parent=localhost` works when the page is served by a local web server (not `file://`): https://discuss.dev.twitch.com/t/localhost-embedded-video/42173 . A 2020 thread reports HTTPS-only behaviour on localhost; not confirmed in the official docs, so check in the dev setup.
- **Minimum size:** "Embedded video windows must be at least 400x300 pixels." This matters for the laptop screen on phones: the iframe must be at least 400x300 CSS px; scale the laptop frame around it, or on narrow screens show a poster + "Watch on Twitch" link instead of the player.
- **Autoplay:** `autoplay` defaults to `true` for live and VODs; set `muted: true` (default `false`). "Minimum size requirements and visibility are necessary for autoplay to begin", and on mobile "video cannot be played without user interaction."
- **Overlaying a click-through link: not allowed.** "Embeds must utilize only Twitch-approved player elements and should not be obscured in any way by other page elements" (https://dev.twitch.tv/docs/embed/). Twitch "reserves the right to revoke your ability to use our embeddable experiences, for any reason, at any time" (same page). So **do not put a transparent link over the player.** Instead:
  - put the "Watch on Twitch" link on the laptop bezel or under the screen, outside the iframe; the player's own Twitch logo already links to Twitch; or
  - show a non-iframe poster (offline image or VOD thumbnail) that is itself the link, and only mount the player when the laptop is on screen.
- Use of embeds is also subject to the Twitch Developer Services Agreement (https://dev.twitch.tv/docs/embed/); I could not load its text in this pass.
- Switching sources: `Twitch.Player` options take one of `channel`, `video`, `collection`; if `channel` is set with `video`, only `channel` is used. `setChannel()` / `setVideo()` switch at runtime; events `READY`, `ONLINE`, `OFFLINE`, `PLAYING` exist (https://dev.twitch.tv/docs/embed/video-and-clips/).

### Client logic

1. Fetch `/api/live`.
2. If `twitch.live` → `new Twitch.Player(el, { channel, parent, muted: true })`.
3. Else if `vodId` → `{ video: vodId, parent, muted: true }`; also listen for `ONLINE` on a lightweight channel check, or just re-fetch `/api/live` every few minutes while the tab is visible.
4. Else → static offline poster linking to `https://www.twitch.tv/thelastsafe`.
5. If `/api/live` fails → default to `{ channel: 'thelastsafe' }`. The player then shows Twitch's own offline state; the `ONLINE` event still fires if they go live.

## VOD retention and fallback

Twitch Help, "On-Demand Content": past broadcasts are kept **60 days** for Partners (and Prime/Turbo users), **14 days** for Affiliates, **7 days** for everyone else. Highlights don't expire but share a 100-hour cap with Uploads (https://help.twitch.tv/articles/en_US/Knowledge/video-on-demand). Past broadcasts only exist if the channel has "Store past broadcasts" turned on (same page, per search summary of help.twitch.tv; confirm in the channel settings).

Fallback order when not live:
1. latest `archive` VOD;
2. else latest `highlight` (`type=highlight`, same endpoint);
3. else the offline poster + link.

Which tier `thelastsafe` is on (Partner / Affiliate) is unknown; it decides whether a 60-, 14- or 7-day gap between streams empties the VOD list.

## WZLabs: upcoming slot and stream URL

Probed 2026-11-19 15:18 UTC:

- `GET https://wzlabs.it/api/tournament/recap` → `200`, keys `latest`, `upcoming`, `followed`; **`upcoming` is `null`** (as on the earlier research date), so its shape **could not be observed**. `latest` contains `id, title, host, slug, startAtUtc, tournamentMode, targetScore, winner, group, displayGroup, topTeams`, and **no `streamUrl`**. No CORS or cache headers in the response (`Server: Kestrel`).
- `GET https://wzlabs.it/api/tournament/virtualize?Start=0&Count=100` → `{ tournaments, start, count, totalItems: 132 }`, **sorted newest `startAtUtc` first**. Every item has `streamUrl` plus `title, host, slug, startAtUtc, teamSize, totalGames, isPrivate, editors, discordGuildId, …`.
- `streamUrl` values seen in the first 100: `https://www.twitch.tv/thelastsafe` (51), `..` (14), `.` (13), `https://www.twitch.tv/codwarzoneitalia` (6), `https://twitch.tv/thelastsafe` (3), `Aaa` (3), `00` (2), `https://www.twitch.tv/THELASTSAFE` (2), `https://twitch.tv/codwarzoneitalia` (2), `''`, `-`, bare `thelastsafe`, and one with a leading space.

**Recommended derivation of "upcoming":** take `virtualize?Start=0&Count=100`, keep items with `startAtUtc > now` and `isPrivate == false`. Don't rely on `recap.upcoming` alone, because its shape is unknown and `recap.latest` omits `streamUrl`. Return only `title, host, startAtUtc, teamSize, totalGames, channel`; **never pass `editors`, `discordGuildId` or team rows to the browser.**

**Mapping `streamUrl` → channel:** trim, lower-case, match `twitch\.tv/([a-z0-9_]+)` or a bare `^[a-z0-9_]+$`. If nothing matches (`.`, `..`, `00`, `Aaa`, `-`, empty), use `thelastsafe`. Which channel the laptop embeds:
- `twitch.channel` stays **`thelastsafe`** (the page is about The Last Safe).
- Each upcoming item carries its own `channel` for a "watch on …" link. If the user wants the laptop to switch to a partner channel during a partner-streamed event, that is a product decision. Whether a channel exists can be checked with Helix Get Users, which wasn't fetched in this pass.

Filtering by "is this a TLS event" (host spellings vary) is the user's call from the tournament-history answer; the feed can keep everything upcoming or only `channel == thelastsafe`.

**When nothing is upcoming** (today's state): hide the list and show a short line plus a link to The Last Safe's Discord/Twitch, rather than an empty table. The copy is the user's decision.

## Failure handling

- Twitch 401 → new app token, retry once. 429 → serve stale (`stale-if-error`) and respect `Ratelimit-Reset` (https://dev.twitch.tv/docs/api/guide/).
- WZLabs down or the shape changed → return `upcoming: []` and keep the Twitch part; validate fields before use. Because the API is undocumented, put a timeout (e.g. 3 s) on the fetch.
- Whole function fails → the CDN serves the stale copy within `stale-if-error`; the client falls back to `{ channel: 'thelastsafe' }`.

## Hosting notes

- Vercel's ToS: "You shall only use the Services under a Hobby plan for your personal or non-commercial use" (https://vercel.com/legal/terms, section 4). A landing page for CompHub / The Last Safe may count as commercial; **the user should decide whether that means Pro**. The function design itself is the same on either plan.
- Netlify Functions are an equivalent alternative. I didn't verify Netlify's CDN handling of `s-maxage` / `stale-while-revalidate` in this pass.
- With Next.js, this is a Route Handler (`app/api/live/route.ts`). With Vite, a `api/live.ts` file under Vercel's "other" framework convention works the same way (both shown in https://vercel.com/docs/caching/cdn-cache).

## What the user must set up

1. **Twitch developer application**, created by the user at https://dev.twitch.tv/console (log in with a Twitch account that has 2FA). Copy the **Client ID** and generate a **Client Secret**. Put them only into the host's environment variables (`TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`), never in the repo or the client bundle. The agent never handles these values.
2. **Production domain(s)** to list as embed parents. The domain must have HTTPS.
3. Ask The Last Safe to confirm that **"Store past broadcasts"** is on and which tier the channel is (Partner/Affiliate), since that sets VOD retention.
4. **Email WZLabs (info@wzlabs.it) before launch.** The API is undocumented, its `upcoming` shape is unobserved, and the page would poll it about once a minute per region. Ask: (a) permission to read `/api/tournament/*` from a server; (b) the shape of `recap.upcoming`; (c) whether `streamUrl` will be filled reliably for upcoming events; (d) a preferred polling rate or a contact if it changes. Until they reply, the feed should degrade to "no upcoming" silently.

## Open questions

- Shape of `recap.upcoming` (never non-null on either probe).
- Should the laptop switch to a partner's channel (e.g. `codwarzoneitalia`) when the next event streams there, or always stay on `thelastsafe`?
- Which upcoming events to list: all of WZLabs, or only TLS-linked ones (host / streamUrl / group filters)?
- Vercel Hobby vs Pro given the non-commercial clause.
- Behaviour on narrow phones: the 400x300 minimum vs the laptop graphic. Player or poster + link?
- `parent=localhost` over plain HTTP: forum evidence conflicts; verify in dev.
- The Twitch Developer Services Agreement text wasn't read (page didn't render for the fetcher).
