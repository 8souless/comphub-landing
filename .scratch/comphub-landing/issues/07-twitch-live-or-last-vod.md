Type: research
Status: resolved
Blocked by:
Research: ../research/live-feed.md

# How does the laptop know The Last Safe is live, and find their last VOD?

## Question

**Widened 2026-11-19 (user):** the page's only live data is **upcoming tournaments from WZLabs** (when they get posted) plus **The Last Safe's Twitch** (live, else the last VOD). Find the best way to connect the two into one feed: for example, an upcoming WZLabs tournament's stream URL tells the laptop which channel to show. See the [tournament ticket's answer](09-tournament-history.md) for the WZLabs API facts (public JSON, no CORS, `/api/tournament/recap` has an upcoming slot). Also answer: how the page learns about a newly posted tournament (server-side fetch on request with caching, a scheduled rebuild, or a webhook), and what it shows when nothing is upcoming.

The laptop scene embeds The Last Safe's Twitch (`thelastsafe`). The user wants it to play the live stream when they're live, and otherwise the **latest VOD**. Clicking it opens Twitch. The prototype shows that the Twitch embed's `ONLINE`/`OFFLINE` events cover the live case without credentials. Finding the latest VOD id needs the Twitch Helix API (`GET /videos?user_id=…&type=archive`), which needs an app access token, so it can't run in the browser.

Find out, from primary sources (Twitch developer docs):

- The cleanest way to get "live, or else the latest archive VOD": a tiny server or edge endpoint with an app access token, a cron that writes the id into a static file, or anything the embed offers natively when offline.
- Embed requirements: `parent` domains for every host the page runs on (production, previews, localhost), autoplay rules (muted), mobile behaviour, and whether the player may be overlaid with a click-through link.
- Rate limits and token lifetime for the chosen approach, and what to show if the API fails.
- Whether VODs can expire (Twitch VOD retention) and what to fall back to: a highlight or clip, or the offline screen.

Output: a recommended mechanism with citations. It also feeds the framework and hosting fog, because it needs somewhere to run.

## Answer

Resolved by research, 2026-11-19 ([findings with citations](../research/live-feed.md)):

- **One small server endpoint, `GET /api/live`,** cached at the CDN (`s-maxage=60, stale-while-revalidate=300, stale-if-error=86400`). It returns `{upcoming[], twitch:{live, channel, vodId|null}, fetchedAt}`.
  - It holds the Twitch app token server-side and calls Helix: Get Streams (live?), then Get Videos (latest archive, else highlight, else none).
  - It reads the WZLabs tournament list and derives "upcoming" itself (start date after now, not private). `recap.upcoming` was null when probed, so its shape is unknown.
  - It parses each tournament's messy `streamUrl` into a Twitch login, falling back to `thelastsafe`.
  - It never sends editors, Discord ids or team rows to the browser.
- **Live switching** between cache refreshes comes from the player's own ONLINE/OFFLINE events.
- **Rejected:**
  - Scheduled static files: Vercel's free plan runs them only once a day.
  - EventSub: needs a public webhook and stored state.
  - The embed alone: no documented VOD fallback.
- **Consequences:**
  - The page needs a host that runs functions; a purely static deploy is out (feeds the framework fog).
  - Twitch forbids covering the player with other elements. So **"click to open Twitch" is a link on the laptop bezel, or a clickable poster image instead of the live player**, never an overlay.
  - The player needs at least 400×300 px, which matters for phones.
  - It needs `parent=<hostname>` for every host, HTTPS, and muted autoplay.
- **The user must:**
  1. Create a Twitch developer app and put its id and secret only into the host's environment variables.
  2. Supply the production domain.
  3. Ask The Last Safe whether "Store past broadcasts" is on, and whether the channel is Partner or Affiliate. VODs last 60, 14 or 7 days respectively.
  4. Email WZLabs before relying on their undocumented API.
  5. Note that Vercel's free plan is for non-commercial use only.
