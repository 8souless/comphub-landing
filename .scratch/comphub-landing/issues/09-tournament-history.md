Type: research
Status: resolved
Blocked by:
Research: ../research/tournament-history.md

# What tournaments have been played, and what public data can the page show?

## Question

The user wants the page to carry real tournament data, not placeholders. From public sources only (wzlabs.it tournament pages and leaderboards, The Last Safe's Twitch, Discord announcements and Instagram, and any CompHub material the user supplies), gather:

- Past tournaments: name, date, map (Hajin, Rebirth Island, Zodiac or other), mode, format (team size, number of games), number of teams.
- Results: winners and podium, standout stats (kills, placements) where published.
- What's live or upcoming now, and whether wzlabs.it exposes it in a form the page could read (a public page, an API, an embed).
- Whether showing player or team names needs their consent, or is already public on the partner's own pages.

Output: a data sheet with links, plus a note on how the page could keep it fresh. Flag anything the user must confirm.

## Answer

Decided by the user, 2026-11-19, after reading the [research](../research/tournament-history.md):

- **No tournament history on the page.** No past results, podiums, stats or player names. Choosing tournaments, maps and modes stays with The Last Safe and WZLabs; the page doesn't pick or describe them.
- **The page shows only what's coming and what's on air:**
  - **upcoming tournaments, as soon as WZLabs posts them**
  - **The Last Safe's Twitch:** live when it's live, otherwise the last VOD
- **The maps are pure cinematic scroll** (Hajin → Rebirth Island → Zodiac), not tied to tournament data.

Facts from the research that the next step relies on:

- wzlabs.it has a public, no-login JSON API, which needs a server-side or build-time fetch because it sends no CORS headers.
  - `/api/tournament/recap` returns the latest tournament plus an upcoming slot.
  - `/api/tournament/virtualize` returns the full list.
  - Each tournament carries a start date, title, host, team size and a **stream URL**.
- On 2026-11-19 nothing was listed as upcoming.
- The API is undocumented, so asking WZLabs (info@wzlabs.it) before relying on it is advisable.

How the upcoming feed and Twitch connect is the [live-feed ticket](07-twitch-live-or-last-vod.md).
