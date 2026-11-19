# Live data and prizes: WZLabs API, Twitch embed, hosting, prize rules

Researched 2026-11-19. Public sources only; no log-in, no keys. Builds on `../../comphub-landing/research/tournament-history.md`.

## 1. WZLabs public API

Public, no key (verified with curl today):
- `GET https://wzlabs.it/api/tournament/recap` -> `{latest:{id,title,host,slug,startAtUtc,tournamentMode,targetScore,winner,group,displayGroup,topTeams[{teamName,position,totalScore,displayTeamName}]}, upcoming, followed}`
- `GET https://wzlabs.it/api/tournament/virtualize?Start=0&Count=100` (Count max 100; 132 items)
- `GET https://wzlabs.it/api/tournament/slug/{slug}`, `GET /api/tournament/{id}`, `GET /api/tournament/groups`

Full field list of one tournament (`slug/famefirepower-12-11-26`):
`id, title, host, streamUrl, slug, editors, data{rows,multipliers}, standingsVersion, discordGuildId, isDiscordTournament, excelType, totalGames, chokes, teamSize, hasDiscordEvent, matchPoint, rushPoint, tournamentMode, startAtUtc, wzApiEndpoint, excelUrl, winner, isPrivate, group, targetScore, qualified`.

Trimmed sample:
```json
{"title":"FAME&FIREPOWER","host":"Repullze","streamUrl":"https://www.twitch.tv/thelastsafe",
 "slug":"famefirepower-12-11-26","totalGames":8,"teamSize":2,"tournamentMode":0,
 "startAtUtc":"2026-11-12T17:00:00+00:00","winner":"METAPHOR & SHIFTY","isPrivate":false,
 "group":"PULLZE CHECK 2026","targetScore":null}
```

What is and is not there:
| Wanted | In API? |
|---|---|
| Dates | yes, `startAtUtc` |
| Status | no field; infer (future date = upcoming; `recap.upcoming` was null today) |
| Organizer/host | yes, `host` (free text, inconsistent spelling) |
| Results/standings | yes, `data.rows[]`, `winner`, `recap.topTeams` |
| Stream link | yes, `streamUrl` (often placeholder junk) |
| **Prize pool** | **no** (grep for prize/fee/entry/reward/money: no hits) |
| **Prize split by placement** | **no** |
| **Entry type free/paid** | **no** |
Also exposes `editors` (internal user ids) and `excelUrl` (a Google Sheet link): do not display.

CORS: no `Access-Control-Allow-Origin` header even with an `Origin` request header. Browser cannot call it directly; needs build-time fetch or a server proxy. No published docs or terms for the API; ask WZLabs (info@wzlabs.it) before relying on it.

## 2. Twitch channels
- The Last Safe: `thelastsafe` (also `streamUrl` in WZLabs data).
- WZLabs: no own Twitch channel found in the API data or this pass. Other organizer channels seen in data: `codwarzoneitalia`. **Unverified**: ask the user which channel "WZLabs on Twitch" means.

## 3. Twitch playback without credentials
Source: https://dev.twitch.tv/docs/embed/video-and-clips/ and https://dev.twitch.tv/docs/embed/everything/
- `player.twitch.tv/?channel=NAME&parent=DOMAIN`: live channel. `parent` must list every domain serving the page (incl. `localhost` for tests).
- `?video=v123456`: a specific VOD by id. `?collection=ID`: a collection. If `channel` is given with `video`/`collection`, only `channel` is used.
- Two channels: yes, just two iframes (or a channel switcher that swaps the `channel` param).
- Offline: the docs do not promise a VOD fallback. The interactive JS player (`embed.twitch.tv/embed/v1.js`) fires ONLINE/OFFLINE events, so the page can detect offline client-side with no key and then swap in something. **But it cannot discover the latest VOD id itself.**
- Needs Helix API (client id + app token, so a server function and the user's own Twitch developer app): live status lookup (`GET /helix/streams`) and latest VOD id (`GET /helix/videos?user_id=..&type=archive&first=1`).
- No-credential alternative for "last VOD": a Twitch **collection** the channel owner maintains, or a VOD id the user pastes into CONFIG manually.

## 4. Hosting
- Netlify Functions deploy via Git continuous deployment, the Netlify CLI, or the API (https://docs.netlify.com/functions/deploy/). Netlify Drop is not listed; Drop uploads a static folder with no build, so functions are **not** deployed by Drop (inferred from the docs' list; not stated explicitly).
- Build-time bake: yes. A Netlify build command (Git deploy) or a GitHub Action on a schedule can run a script that fetches the WZLabs API and writes `site/data/tournaments.json`; a Netlify Build Hook triggered by a scheduled job (or Netlify Scheduled Functions) can rebuild daily. With Drop only, the user can run the script locally and re-drop.

## 5. Prize display rules
Source: Activision "Call of Duty Tournaments FAQs" (PDF, undated, appears ~2020-21): https://www.callofduty.com/content/dam/atvi/callofduty/esports-new/Call_of_Duty_Tournaments_FAQs.pdf
- Community tournaments with prizes need Activision approval and a signed licence.
- Single-day cash/cash-value prize pool cap: US$50,000.
- Entry fees need extra review, may only cover organizing costs, cannot feed the prize pool.
- **All Warzone tournaments must be free entry.**
- Sponsors must be Activision-approved.
So: free-entry Warzone events with a prize pool are allowed if licensed; paid-entry Warzone events are not. **Unclear**: the FAQ is dated and I did not find the current licence text or any rule specifically on advertising prize amounts. Safe practice: show prize pools only for events the organizer confirms were licensed, state "free entry", and avoid implying entry fees fund prizes.

## Recommendation (simplest setup)
(a) Live: two Twitch iframes/switcher (`thelastsafe` + the confirmed WZLabs channel), `parent` = the Netlify domain. No keys.
(b) Offline: JS embed OFFLINE event -> show a VOD. Simplest: user puts a VOD id or collection id per channel in CONFIG. Automatic latest VOD needs Helix -> Netlify Function + Twitch dev app (client id/secret as Netlify env vars) -> requires Git or CLI deploy, not Drop.
(c) Tournaments: build-time/local script bakes WZLabs data into a static JSON; **prize pool, prize split and entry type must be hand-entered** in a small curated JSON keyed by slug, since the API has none.

## User to-do
1. Confirm WZLabs' Twitch channel name.
2. Ask WZLabs permission to use the API.
3. Provide prize pool, split by placement, and free-entry confirmation per featured tournament (and that it was Activision-licensed).
4. Choose: manual VOD ids (Drop is fine) or automatic (create Twitch developer app, switch to Git/CLI deploy, set env vars in Netlify themselves).
5. Give the final site domain for the `parent` parameter.
