# Plan: CompHub tournament page — Warzone updates

**Source PRD**: `.claude/prds/comphub-tournament-page.prd.md`
**Selected Milestone**: 4 — Warzone updates
**Complexity**: Small–Medium

## Summary
A short "Latest from Warzone" section: the newest official Warzone headlines and patch notes, each with its date, a kind tag (Patch notes · News) and a link to the official article. Text only, no official images. Pulled on the server from the official Call of Duty Warzone news page, cached, with a hand-edited fallback list so the section never shows stale nonsense or breaks.

## Source (observed 2026-11-21)
- `https://www.callofduty.com/blog/warzone` lists Warzone posts and patch notes as cards: `data-game` (e.g. `warzone`), `data-tag` (e.g. `patch-notes,season-1`), `data-date` ("November 16, 2026"), a `.title` link to `/blog/…` or `/patchnotes/…`.
- `robots.txt`: `User-agent: * / Allow: /`. No RSS feed exists (checked the usual feed URLs: 404).
- Only headline, date, tag and link are shown, each linking to the official article; no images, no body text.

## Design
- `src/lib/warzone-news.ts`: fetch the page server-side (5 s timeout), parse cards with a small, tested parser (the card markup is regular), keep cards whose game is Warzone, newest first, first 6. Every field untrusted: titles capped, links must be `https://www.callofduty.com/(blog|patchnotes)/YYYY/MM/slug`.
- `/api/live` gains `news: { items, source: 'live' | 'fallback' }`; the edge cache already holds it 60 s; a module-level cache keeps the parsed list 6 h so the 1 MB page is fetched rarely.
- Fallback: `CONFIG.newsFallback` (hand-edited list, starts with current real items) when the fetch or parse fails or finds nothing.
- Section `Updates.astro` after the tournament board: kicker "Warzone", heading, list of rows (date · tag · title → link), "All Warzone news" link.
- Copy in five languages; headlines stay in English (official titles).

## Files
| File | Action |
|---|---|
| `src/lib/warzone-news.ts` + `tests/warzone-news.test.ts` | CREATE: fetch, parse, validate, cache |
| `src/lib/live.ts`, `src/lib/live-types.ts`, `tests/live.test.ts` | add `news` to the response |
| `src/scripts/config.ts` | `newsFallback` list |
| `src/components/sections/Updates.astro`, `src/scripts/updates.ts` | CREATE: section and render |
| `src/scripts/live.ts`, `src/pages/index.astro`, `src/i18n/*.ts` | wire it in |

## Validation
All checks; parser tested on a saved card fixture (no live network in tests); screenshots at 1440 and 390; review sub-agent; Lighthouse accessibility ≥ 95.

## Risks
| Risk | Mitigation |
|---|---|
| The official page changes its markup | Parser returns nothing → fallback list; a test pins the current shape |
| Terms of use for showing headlines | Headline + date + link only, always to the official article; no images or text copied |
| Page is ~1 MB | Fetched at most every 6 h per server instance; edge cache in front |
