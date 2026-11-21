# Plan: CompHub tournament page — Tournament hub

**Source PRD**: `.claude/prds/comphub-tournament-page.prd.md`
**Selected Milestone**: 2 — Tournament hub
**Complexity**: Medium

## Summary
The tournaments section shows only The Last Safe's two circuits, **TLS** and **Beru Scrims**, as two distinct types. Each event shows its date, format (team size, games, mode), team count and winner or top three, and links to its standings. The provider's name disappears from the whole page: copy, partnership card and source line. The section becomes the first thing after the hero, laid out as an editorial results board rather than a grid of identical cards.

## What the data gives us (observed 2026-11-21 on the public list, 100 newest events)
- `group` names the circuit when it is set: `TLS_Private dei Soldati`, `TLS_BV`, `TLS_IG`, `Beru Scrims`. Most events (43 of 100) have no group, so the host and title are needed too.
- `host` is typed by hand: `TLS`, `Tls`, `TheLastSafe`, `The Last Safe`, `thelastsafe`, `TLS x BV`, `TLS X IG`, `BERU`, `CWI`, `codwarzoneitalia`.
- Format fields: `teamSize` (3 = trios), `totalGames` (5, 6 or 15), `tournamentMode` (0 = standard, 1 = the 15-game "Switch" format), `matchPoint` (null for all TLS/Beru events so far). Team count = number of standings rows (16, 17 or 48).
- 29 TLS/Beru events since February 2026. None upcoming at the moment, so the "next event" state must look intentional, not empty.

**Circuit rule** (first match wins):
1. `group` starts with `Beru`, or `host` is `BERU`, or the title contains `Beru` → **Beru Scrims**
2. `group` starts with `TLS`, or the host normalises to The Last Safe (including `TLS x …` collaborations) → **TLS**
3. Anything else is dropped (Pullze Check, EWC, Atlanta, Call of Duty, PCL, …).

`BNC DAY …` events are split between `BERU` and `TLS` hosts; see the open question on them.

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Upstream parsing | `src/lib/live.ts:210` (`mapTournament`) | Every upstream field is untrusted: `str()` / `num()` with length caps, slug whitelist, pure function with `now` injected |
| Server errors | `src/lib/live.ts:281` (`buildLive`) | A failing source gives partial data (`[]`), never a failed response |
| Contract | `src/lib/live-types.ts` | One shared type for server and client; new fields are additive and nullable |
| Client render | `src/scripts/tournaments.ts` | DOM built with `el()`, no innerHTML; links only to a whitelisted host; `markNewTabs` |
| Tests | `tests/live.test.ts:58` | Vitest, fixture objects per case, AAA, `now` fixed |
| i18n | `src/i18n/en.ts` + `Dict` | Keys in all five languages, parity test |

## Files to Change
| File | Action | Why |
|---|---|---|
| `src/lib/live-types.ts` | UPDATE | `Tournament` gains `circuit: 'tls' \| 'beru'`, `series: string \| null` (e.g. "Privata dei Soldati"), `teamSize`, `games`, `teams`, `mode: 'standard' \| 'switch'` |
| `src/lib/live.ts` | UPDATE | `circuitOf(raw)` (the rule above), new format fields in `mapTournament`, keep only TLS/Beru, raise limits (upcoming 6, past 9) |
| `src/scripts/tournaments.ts` | REWRITE | Circuit filter (All · TLS · Beru Scrims, a segmented control), "next up" lead card, results board rows: date · circuit · title · format chips · winner · top three · Standings link |
| `src/components/sections/Tournaments.astro` | REWRITE | Section head, the segmented control, a two-circuit intro strip, board styles |
| `src/components/sections/How.astro` | UPDATE | Drop the provider from the partnership card and the steps; sign-up goes through The Last Safe's Discord |
| `src/i18n/*.ts` | UPDATE | New circuit, format and board keys; rewrite every string that names the provider (`tBody`, `tDetails`, `tSource`, `secStep2B`, `secStep4B`, `secRoleWzl`) |
| `tests/live.test.ts` | UPDATE | `circuitOf` cases from the real hosts and groups above; format fields; others dropped |
| `tests/tournaments.test.ts` | CREATE | Pure helpers: format label (e.g. "Trios · 6 games · 16 teams"), circuit filter, next-up pick |

## Tasks
### Task 1: Data
- **Action**: Add `circuitOf`, the format fields and the filter in `src/lib/live.ts`, test-first against fixtures copied from the observed shapes.
- **Validate**: `npm test`; `/api/live` locally returns only TLS and Beru events.

### Task 2: Remove the provider's name
- **Action**: Rewrite the six strings in all five languages (humanizer), the How partnership card and the source line. Link text says "Standings", never the provider.
- **Validate**: `grep -ri wzlabs src/i18n src/components` is empty.

### Task 3: Results board
- **Action**: Segmented circuit filter (keyboard: arrow keys, `aria-pressed`), a "Next up" lead (or an intentional "next date in the Discord" panel when nothing is scheduled), then recent results as a board. Each row: date, circuit tag, title, format chips, winner and top three, Standings link. Apple-design layout and typography; no purple; motion only opacity and transform.
- **Validate**: screenshots at 1440, 1024, 390 and 360 wide; keyboard pass; contrast ≥ 4.5:1.

### Task 4: Review
- **Action**: apple-design and accessibility review in a sub-agent; fix material findings; show the user.
- **Validate**: all checks green, Lighthouse accessibility ≥ 95.

## Validation
```bash
cd site
npm run check && npm run lint && npm test && npx prettier --check . && npm run build
```

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| Hand-typed hosts and groups change, and an event falls into the wrong circuit or none | Medium | Rule covers every value seen; tests pin it; unknown events are dropped, never mislabelled |
| No upcoming events for weeks makes the section look dead | High | Lead with the latest result and a "next date is announced in the Discord" panel |
| The provider changes or blocks its public API | Medium | Already partial-data safe; the section falls back to the Discord panel |
| Data use without a written OK (PRD open question) | Medium | Still open: worth asking The Last Safe before launch |

## Acceptance
- [ ] Only TLS and Beru Scrims events appear, as two distinct circuits with a filter
- [ ] Each event shows date, format, team count and winner/top three, and links to its standings
- [ ] The provider's name appears nowhere on the page
- [ ] The section reads well with zero upcoming events
- [ ] All validation passes; Lighthouse accessibility ≥ 95
