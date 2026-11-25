# Plan: CompHub tournament page — Auto-reveal hero

**Source PRD**: `.claude/prds/comphub-tournament-page.prd.md`
**Selected Milestone**: 1 — Auto-reveal hero
**Complexity**: Medium

## Summary
Replace the scroll-scrubbed film with a hero that plays itself. On load, the door clip plays once (doors part, the Operator on the rooftop, the chibi on the parapet) and settles on a held rooftop frame. The real CompHub lockup sits large in the sky with the Operator's helmet overlapping it, and a small metadata layer frames it. The map bands, route layer, scroll track and 25 MB film download go. Below the hero, the page becomes ordinary scrolling sections.

## Decisions taken (change any before building)
- **Wordmark:** the giant word is the **real lockup image**, scaled large. Typesetting "COMPHUB" in a font would break the "logos only from real brand files" rule. PRD open question 6 stays open for a tournament word instead.
- **Depth:** the hero holds on a single frame, so one static cut-out of the Operator's helmet and shoulders against the sky gives the "figure in front of the word" overlap. It is made with PIL from the hold frame; no AI regeneration.
- **The live Twitch layer is parked:** it is positioned by the scroll film, which this milestone removes. It is taken off the page until milestone 3 rebuilds it inside the monitor. The last-broadcast section stays on the page meanwhile.
- **Media:** a short intro clip (film-v2 0 → 5.03 s, desktop and mobile encodes) plus a hold still replace `film.mp4` and `film-mobile.mp4` (25 MB + 8.8 MB). The desk/monitor frames stay in `assets/film` for milestone 3.

## Patterns to Mirror
| Category | Source | Pattern |
|---|---|---|
| Naming | `site/src/components/Stage.astro`, `site/src/scripts/film-media.ts` | One PascalCase `.astro` component per page part; kebab-case TS modules per concern; pure helpers exported for tests |
| Config | `site/src/scripts/config.ts:54` | Media paths and timings live in the typed `CONFIG` object, never inline in components |
| Errors | `site/src/scripts/film-scrub.ts:117` | A video error falls back once (mobile → desktop encode), then to stills; the page always tells its story |
| Encode | `site/scripts/encode-film.mjs` | Media is produced by a re-runnable script from the master cut, with settings documented in the file header |
| Logging | — | No logging in client code (ESLint `no-console`); CLI scripts print a short report |
| Tests | `site/tests/film-media.test.ts` | Vitest, one file per module, AAA style, checks that every referenced media file exists in `public/` |
| i18n | `site/src/i18n/en.ts` + `Dict` type | New keys in all five dictionaries; parity enforced by `tests/i18n.test.ts` |

## Files to Change
| File | Action | Why |
|---|---|---|
| `site/scripts/encode-film.mjs` | UPDATE | Add outputs: `intro.mp4`, `intro-mobile.mp4` (first 5.03 s), `stills/hero-hold.webp` (the settled frame, 2 widths) |
| `site/scripts/cut-hero-matte.py` | CREATE | PIL-only cut-out of the Operator's helmet and shoulders against the sky from the hold frame → `public/media/hero/operator-matte.webp` (transparent), plus a mask preview for review |
| `site/src/scripts/config.ts` | UPDATE | `CONFIG.intro { desktop, mobile, hold, matte, duration }`; remove `segments`, `screen`, map band data no longer shown (map POI data deleted) |
| `site/src/scripts/hero-intro.ts` | CREATE | Plays the intro once on load, syncs the CH split to the door opening, settles on the hold frame; reduced motion and video failure → hold frame immediately |
| `site/src/scripts/film-scrub.ts` | DELETE | Scroll scrubbing, the KP map and layer fades are no longer used |
| `site/src/scripts/film-media.ts` | UPDATE | Keep `chooseEncode`; drop segment/still helpers that served the scrub |
| `site/src/scripts/maps.ts`, `site/src/components/MapBand.astro`, `site/src/components/RouteLayer.astro` | DELETE | Map bands and route text removed (PRD MVP) |
| `site/src/components/LiveLayer.astro`, `site/src/scripts/live-player.ts`, `site/src/scripts/live-screen.ts` | PARK (remove from page, keep files) | Rebuilt inside the monitor in milestone 3; tests for `live-screen` stay |
| `site/src/components/Stage.astro` | UPDATE | Hero stage: video → wordmark layer → operator cut-out → metadata, all on one 16:9 cover box so the layers line up at every size |
| `site/src/components/HeroLayers.astro` | REWRITE | Editorial metadata layer: kicker ("Competitive Warzone tournaments"), "Hosted by The Last Safe", circuits (TLS · Beru Scrims), primary Discord action, scroll cue. Letter-by-letter reveal of the lockup and fade-up of the metadata after the doors part |
| `site/src/components/Brand.astro`, `site/src/components/Split.astro`, `site/src/components/Loader.astro` | UPDATE | Brand becomes the hero wordmark (docks into the island on scroll); split halves timed to the clip, not scroll; loader only while the intro buffers (short) |
| `site/src/components/Dock.astro` | UPDATE | Island appears when the hero scrolls out (IntersectionObserver), not at a fixed vh |
| `site/src/pages/index.astro` | UPDATE | Hero section, then the existing sections; remove `#track`, map bands, route and live layers |
| `site/src/scripts/main.ts` | UPDATE | Wire `hero-intro` instead of `film-scrub` |
| `site/src/i18n/*.ts` | UPDATE | Hero metadata keys; delete map, route and scroll-hint keys made unused |
| `site/public/media/film.mp4`, `film-mobile.mp4`, `stills/seg-*.webp`, `maps/*` | DELETE (Recycle Bin) | No longer used; the masters stay in `assets/` |
| `site/tests/film-media.test.ts`, `site/tests/config.test.ts` | UPDATE | Drop scrub/segment tests; add intro config and media-exists checks |
| `site/tests/hero-intro.test.ts` | CREATE | Pure timing helpers: split offset per clip time, settled state, reduced-motion path |

## Tasks
### Task 1: Hero media
- **Action**: Extend `encode-film.mjs` to cut the intro (0 → 5.03 s, keyframe-dense, faststart, desktop and mobile) and the hold still from `assets/film/film-v2.mp4`. Write `cut-hero-matte.py` (PIL only, numpy isn't installed) to cut the Operator's helmet and shoulders out of the sky on the hold frame, with a feathered edge. Produce a mask preview for review.
- **Mirror**: `encode-film.mjs` header and report style.
- **Validate**: `node scripts/encode-film.mjs ../assets/film/film-v2.mp4 --only intro,hold` reports sizes (intro ≤ 2 MB desktop, ≤ 1 MB mobile); the matte preview checked by eye at 1440×900 and 390×844.

### Task 2: Strip the scroll film
- **Action**: Delete `film-scrub.ts`, `maps.ts`, `MapBand.astro`, `RouteLayer.astro`, `#track`; take `LiveLayer` off the page; prune `config.ts`, `film-media.ts`, i18n keys and tests; move unused public media to the Recycle Bin.
- **Mirror**: The existing "remove unused keys in all five dictionaries" practice.
- **Validate**: `npm run check && npm run lint && npm test && npm run build`; grep shows no references to removed modules.

### Task 3: Self-opening intro
- **Action**: `hero-intro.ts` plays the clip muted and inline once, drives the CH split from `video.currentTime`, then pauses on the last frame and swaps in the hold still. Reduced motion, autoplay refusal or a load error → hold still at once, with no motion. Then the lockup letter reveal and metadata fade-up (opacity and transform only, 60 fps, timings per the apple-design `motion.md`).
- **Mirror**: Error fallback pattern from `film-scrub.ts:117`.
- **Validate**: unit tests for the timing helpers; browser check that the doors open without scrolling, end on the hold frame, and reload into the same state.

### Task 4: Editorial hero composition
- **Action**: Stage layers in one cover box: video/hold → lockup (large, in the sky) → operator matte → metadata. Small caps metadata row (circuits, "Hosted by The Last Safe"), primary "Join The Last Safe's Discord" action and a secondary "Watch on Twitch", scroll cue. Type and spacing per apple-design `typography.md` and `layout.md`; copy through the humanizer skill.
- **Mirror**: Tokens in `site/src/styles/tokens.css`; components scoped per file.
- **Validate**: screenshots at 1440×900, 1024×768, 390×844, 360×740; helmet overlaps the lockup at each size; all text ≥ 4.5:1 over the frame; nothing crosses the figure's face.

### Task 5: Dock and hand-off to the sections
- **Action**: The lockup docks into the island when the hero scrolls out; the island shows from then on, and on keyboard focus. The first section follows the hero directly.
- **Mirror**: Dock hooks (`#dock.on`, `:focus-within`) kept.
- **Validate**: Tab order (skip link → dock → hero actions); the island never covers headings (`scroll-padding-top`).

### Task 6: Review
- **Action**: apple-design review of the hero (motion, typography, layout, materials, accessibility files) and an impeccable finish review; fix material findings; show the user.
- **Validate**: Lighthouse accessibility ≥ 95; hero legible in ≤ 3 s on fast 4G (performance trace); user sign-off on milestone 1.

## Validation
```bash
cd site
npm run check
npm run lint
npm test
npx prettier --check .
npm run build
node scripts/encode-film.mjs ../assets/film/film-v2.mp4 --only intro,hold
```

## Risks
| Risk | Likelihood | Mitigation |
|---|---|---|
| A PIL-only cut-out leaves a halo around the helmet against the sky | Medium | Feathered edge plus a 1–2 px choke; review at 2× DPR. If it fails, keep the lockup fully in the sky with no overlap |
| Autoplay is blocked (iOS Low Power Mode, data saver) | Medium | Muted, `playsinline` playback; on refusal show the hold frame and the reveal still runs |
| Cover cropping misaligns the matte on unusual aspect ratios | Medium | All hero layers share one 16:9 cover box; check at 4 aspect ratios |
| The user misses the scroll film | Medium | Show milestone 1 before milestones 2–4; the desk/monitor footage returns in milestone 3 |
| Removing the live layer leaves no live status until milestone 3 | Low | The last-broadcast section keeps "Watch on Twitch"; milestone 3 follows directly |

## Acceptance
- [ ] Doors open by themselves on load and settle on the rooftop hold frame; no scroll needed
- [ ] Lockup large in the sky, Operator's helmet overlapping it, metadata layer legible at all four sizes
- [ ] Map bands, route layer, scroll track and the 25 MB film are gone
- [ ] Reduced motion and video failure show the settled hero immediately
- [ ] All validation commands pass; Lighthouse accessibility ≥ 95
- [ ] Patterns mirrored, not reinvented
- [ ] User signs off on the hero
