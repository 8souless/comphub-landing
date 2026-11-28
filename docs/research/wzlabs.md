# WZLabs data for CompHub (Beru + The Last Safe)

Researched 2026-11-25 with 5 light read-only `GET`s (curl, no login, no secret). Builds on the old site's notes in `comp landing/.scratch/comphub-landing-round-2/research/live-data-and-prizes.md` and the already-working `src/lib/live.ts` (`tournaments()` + `mapTournament`). Sample: `wzlabs-snapshot.json`.

## Endpoints (all public, no key, no auth)

| Method + URL | Returns | Size |
|---|---|---|
| `GET https://wzlabs.it/api/tournament/virtualize?Start=0&Count=100` | `{tournaments[], start, count, totalItems}` (132 total, newest `startAtUtc` first, Count max 100; page with `Start=100`) | ~1.6 MB (full standings inside each item) |
| `GET https://wzlabs.it/api/tournament/slug/{slug}` | one full tournament | ~13 KB |
| `GET https://wzlabs.it/api/tournament/{id}` | same, by GUID | ~13 KB |
| `GET https://wzlabs.it/api/tournament/recap` | `{latest{...topTeams[3]}, upcoming, followed}`; `upcoming` and `followed` are `null` | 0.7 KB |
| `GET https://wzlabs.it/api/tournament/groups` | `string[]` of group names (series), e.g. `"Beru Scrims"`, `"TLS_Private dei Soldati"`, `"TLS_BV"`, `"TLS_IG"` | 0.4 KB |
| Human page: `https://wzlabs.it/tournament/{slug}`, list `https://wzlabs.it/tournaments` | Blazor, client-rendered (not scrapable; link out only) | |

Headers: `Server: Kestrel`, JSON UTF-8, **no CORS header, no `Cache-Control`, no rate-limit headers**. Browser cannot call it; server-side only. `robots.txt` is a 404 (no crawl rules).

Auth: none required. Do not send any key.

Terms (https://wzlabs.it/legal/tos, updated 02/11/2026): silent on API/scraping/data reuse; forbids unauthorized reproduction of site content (logos, graphics, software) and attacks on site function. Leaderboard data is entered by teams/staff. No published API docs. Contact info@wzlabs.it: ask permission and a polling preference before launch (already recommended in the old research). Stay polite: one cached request per minute per region at most; never use `virtualize` more than that; prefer `slug/{slug}` (13 KB) for detail.

## No status, maps or schedule fields

The API has NO `status`, NO maps, NO round-by-round schedule, NO prize/fee/entry data. Derive:
- Status: `startAtUtc > now` -> upcoming; no `winner` and within 6 h of start -> live; else finished (this is what `statusOf` in `live.ts` already does). `recap.upcoming` is always null today, so ignore it.
- Schedule: only `startAtUtc` (UTC) and `totalGames` (number of rounds/lobbies). No per-game times.
- Maps: not in the API. Show none, or hand-enter in `content.ts`.
- Format: `teamSize` (2 = duos, 3 = trios), `totalGames`, `tournamentMode` (0 = placement points with `data.multipliers`; 1 = race to `targetScore`, e.g. ITA ORG SCRIM: 15 games, target 135), `kind` (always 0), `isBracket`, `isMultiplayer`.

## Item schema (virtualize item; from observed data)

```
id: string(guid)  title: string  host: string (free text, inconsistent)
streamUrl: string ("https://www.twitch.tv/thelastsafe", "", ".", "..", "-" are junk)
slug: string  editors: string[] (internal ids, DO NOT use)
data: { rows: Row[], multipliers: { defaultMultiplier:number, multipliersByPlacement:[{placement,multiplier}] } }
Row: { teamId, teamName, displayTeamName, displayPlayersLabel, players: string[], logoUrl:null|string,
       playerLogoUrls:{}, rounds: [{kills,placement,total,extraScore,killsByPlayer:number[]}] }
totalGames, teamSize, tournamentMode, targetScore:null|number, chokes, matchPoint, rushPoint,
startAtUtc: ISO string, winner: string ("" when none), isPrivate: bool, group: null|string,
discordGuildId, isDiscordTournament, hasDiscordEvent, excelType, excelUrl (do not show), wzApiEndpoint,
standingsVersion, qualified, kind, bracket, isBracket, multiplayer, isMultiplayer
```
Standings are not pre-sorted: team score = sum of `rounds[].total`; sort descending (verified against `winner`). `recap.latest.topTeams` gives the top 3 only for the latest event.

## Identifying the two tournaments (no ids exist; match by text)

No tournament is literally called "Beru Tournament/Cup". Beru shows up as:
- Host `BERU`: `BNC GLOBAL STANDINGS` (2026-10-07), `BNC DAY ONE` (10-08), `BNC DAY TWO` (10-09), `ITA ORG SCRIM` (10-01, group `Beru Scrims`). "BNC" is the Beru series (name expansion not stated by WZLabs; confirm with the user: likely Beru Nations Cup).
- `Beru Scrims 04/11` (2026-11-04, host `The Last Safe`, 6 games, trios, winner NOIR MSH, 16 teams); group `Beru Scrims` exists.
Rule: `/beru/i` on title+host+group, or title starts with `BNC `.

The Last Safe: host field is `TLS`, `TheLastSafe`, `The Last Safe`, `TLS x BV`, `bv x tls`, or `streamUrl` is `twitch.tv/thelastsafe`. 71 of 100 fetched items match (BNC DAY THREE-FIVE are TLS-hosted, `LA PRIVATA DEI SOLDATI` weekly series, `TLS x BV` scrims). Groups: `TLS_Private dei Soldati`, `TLS_BV`, `TLS_IG`. Match by case-insensitive host regex `^(tls|the ?last ?safe)|x tls` or stream login `thelastsafe`.

## Current state (2026-11-25)

No upcoming and no live tournament exists; newest is `FAME&FIREPOWER` (2026-11-12, host Repullze, finished). Newest Beru: `Beru Scrims 04/11` (finished). Newest TLS: same event plus `BNC DAY FIVE` (2026-10-21, finished). So the page must have a good empty state: "no event scheduled" + Discord/Twitch CTAs. Past events: allowed to be dropped entirely.

## Product rule mapping (user: no past teams / participants as marquee)

Show only: `name, date, status, format (teamSize x totalGames, mode), schedule (start time, local), stream, link to wzlabs page`. Leaderboard top rows ONLY when `status === 'live'` (3-5 rows, team name + score). Never output `winner`, `players`, `displayPlayersLabel`, or finished standings; the existing `Tournament.winner` and `tournaments.past` in `live.ts` conflict with this rule and should be removed from the type and UI.

## Field mapping

| UI | API |
|---|---|
| name | `title` (trim, collapse spaces) |
| start | `startAtUtc` -> ISO |
| status | derived (above) |
| format | `${teamSize===2?'Duos':teamSize===3?'Trios':teamSize+'-player'}`, `totalGames` games, mode 1 => `targetScore` |
| series | `group` (null ok) |
| stream | `streamUrl` -> twitch login if matches `^https?://(www.)?twitch.tv/<login>/?$`, else null |
| link | `https://wzlabs.it/tournament/{slug}` |
| leaderboard (live only) | sort `data.rows` by sum of `rounds[].total`; map `displayTeamName`, `score`, `games` played |
| maps | none (static copy only) |

## Caching and failure

Server-side only, in the existing `/api/live` shape: fetch `virtualize` (5 s timeout, already in `get()`), response header `Cache-Control: s-maxage=60, stale-while-revalidate=120`, plus an in-memory 60 s cache keyed by URL. `virtualize` is 1.6 MB, so for the live leaderboard fetch `slug/{slug}` (13 KB) only when an event is live; use `Count=20` instead of 100 since only upcoming/live items matter (list is newest first; upcoming events appear at the top). On failure return `tournaments: []` plus `degraded: true`, never throw, keep Twitch data. Validate every field (slug regex, finite dates) as `mapTournament` does; ignore `isPrivate`.

## Proposed TypeScript type

```ts
export type TournamentStatus = 'upcoming' | 'live' | 'finished';
export type TournamentSeries = 'beru' | 'tls' | 'other';

export interface LeaderboardRow { readonly position: number; readonly team: string; readonly score: number; readonly games: number }

export interface Tournament {
  readonly slug: string;
  readonly name: string;
  readonly startsAt: string | null;      // ISO UTC
  readonly status: TournamentStatus;
  readonly series: TournamentSeries;
  readonly group: string | null;
  readonly format: { readonly teamSize: number; readonly games: number; readonly mode: 'placement' | 'target-score'; readonly targetScore: number | null };
  readonly stream: string | null;        // twitch login
  readonly url: string;                  // https://wzlabs.it/tournament/{slug}
  readonly leaderboard: readonly LeaderboardRow[] | null; // only when status === 'live'
}
// No winner, players or past list by product rule. Maps: none in API.
```
