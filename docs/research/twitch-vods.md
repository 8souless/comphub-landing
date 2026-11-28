# Twitch VODs without API keys (Phase 4)

Date: 2026-11-26. Code: `src/lib/twitch-vods.ts`, `src/lib/tournaments-vods.ts`, `src/pages/api/vods.ts`.

## Method

We used the approach from api-anything (github.com/goodnight000/api-anything, MIT): find the read the site's own frontend makes, call it as JSON over plain HTTP, sort failures into classes, and fix it when it breaks. api-anything 0.5.0 has no Twitch operation in its catalogue.

The discovery ran only in the session scratch dir, with `API_ANYTHING_HOME` set to that dir and `API_ANYTHING_LOCAL_ONLY=1`, so nothing was shared with or published to the catalogue:

```
npx -y api-anything learn 'https://www.twitch.tv/{login}/videos?filter=archives&sort=time' \
  --args login=thelastsafe --args2 login=shroud --args3 login=summit1g --site twitch.tv --op channel_archives
```

`learn` loaded the page in a headless browser and captured about 24 POSTs to `https://gql.twitch.tv/gql`. It then **refused to save an operation**. It picks requests automatically, and here it chose the GDPR `Consent` batch. Its rule is that a GraphQL POST carrying only a persisted-query hash "may be a mutation", so it learns no op from it. We used `api-anything inspect <captureId> <requestId>` on the captures instead. Request 235 (a batched POST) carries the operation the videos page uses:

```json
{"operationName":"FilterableVideoTower_Videos",
 "variables":{"includePreviewBlur":false,"limit":30,"channelOwnerLogin":"thelastsafe","broadcastType":"ARCHIVE","videoSort":"TIME"},
 "extensions":{"persistedQuery":{"version":1,"sha256Hash":"67004f7881e65c297936f32c75246470629557a393788fb5a69d6d9a25a8fd5f"}}}
```

We checked it with **one** plain request, with no cookies and no integrity token: HTTP 200, about 27 KB, 20 archives, `hasNextPage: true`. The Client-Id we sent is the public one the twitch.tv web player sends from every browser:

```
POST https://gql.twitch.tv/gql
Client-Id: kimne78kx3ncx6brgo4mv6wki5h1ko
Content-Type: text/plain;charset=UTF-8
body: the JSON above with limit 20
```

The resized thumbnails also checked out: one HEAD request each for `-640x360.jpg` and `-1280x720.jpg` returned 200 image/jpeg.

## Response fields used

From `data.user.videos.edges[].node`:

| field | use | validation |
|---|---|---|
| `id` | `Vod.id`, url `https://www.twitch.tv/videos/{id}` | `^\d{1,20}$`, else the item is dropped |
| `title` | `Vod.title` | trimmed, whitespace collapsed, max 200 chars |
| `publishedAt` | `Vod.createdAt` (for archives this is the broadcast start) | must parse as a date, else dropped |
| `lengthSeconds` | `Vod.durationSec` | integer, 1 to 48 h, else dropped |
| `previewThumbnailURL` | `Vod.thumbnail` | `-320x180` rewritten to `-640x360`; https and `*.jtvnw.net` only; must end in 640x360 or 1280x720; else `null` |

`data.user === null` (unknown channel) counts as ok and empty. Every other field is ignored: owner, game, view counts, cursors.

Recorded fixture, trimmed to 3 items with public titles only: `tests/fixtures/twitch/gql-videos-ok.json`. The error fixtures and the Helix fixture are synthetic. They are built from the documented shapes and are marked by their file names.

## Failure classes (the "classify" step)

| class | when | effect |
|---|---|---|
| `blocked` | HTTP 401/403/429; an HTML page instead of JSON (challenge); a GraphQL error mentioning integrity or a rate limit | 1 min cache, `/api/vods` caches 10 s |
| `changed` | unparseable JSON; `data.user.videos.edges` missing; every item fails validation; `PersistedQueryNotFound` (Twitch rotated the hash) | same; **repair** = re-run the discovery above and update `VIDEOS_QUERY` |
| `error` | timeout (5 s), network error, 5xx, body over 1 MB, any other GraphQL error, invalid login | same |

`fetchVods` never throws. `/api/tournaments` only attaches VODs on `ok`. On any failure the tournaments response is unchanged.

## Helix (the official path)

When `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET` are set, Helix is tried first:

1. App token: `appToken` from `src/lib/live.ts`, shared and cached.
2. `GET /helix/users?login=`
3. `GET /helix/videos?user_id=&type=archive&first=20`

Durations go through `parseDuration` and thumbnails through `vodThumbnail` (1280x720), both shared helpers. If Helix gives any status other than ok, the GraphQL path runs as a fallback. A blocked Helix call also drops the cached token. Helix is documented, stable and within the Developer Agreement, so it is the right long-term source once keys exist in Vercel.

## Matching to tournaments

`matchVod(startIso, vods)` returns the archive whose start lies between 2 h before and 8 h after the tournament start, choosing the closest; otherwise `null`. Only finished TLS/BERU events get a `vod`, and archives come from `thelastsafe`, which streams both. The VOD fetch happens only when there is at least one past event.

## Risks

- **Undocumented endpoint.** `gql.twitch.tv` is Twitch's private API. The persisted-query hash, field names or Client-Id rules can change without notice. The `changed` status shows when that happens, and the fix is to re-run discovery.
- **Blocking.** Twitch can require the Client-Integrity token (it already uses one for some operations; the capture shows a `/integrity` call) or rate-limit server IPs. This read currently works without it. Load is kept low: one call per 10 min per login, failures cached for 1 min, edge cache s-maxage 600.
- **Terms of service.** Twitch's Terms of Service and Developer Agreement expect third parties to use the documented API (Helix). Calling the private GraphQL API with the web Client-Id is outside that and could be treated as unauthorised automated access. Recommendation: set the Helix keys in Vercel, so the GraphQL path stays an emergency fallback only, or remove it.
- **Product rule.** VOD titles are written by the streamer. They could in theory name teams or a winner. Titles are passed through as is; if that matters, the view can show a neutral label instead of the title.
