# Plan: CompHub landing (Embers Foundry motion)

Status (2026-11-25): phases 1-7 BUILT AND VERIFIED (317 unit tests, 97% statements / 93% branches, 42 Playwright tests twice green, astro check 0 errors, eslint clean, build passes with CSP). Phase 8 (real art, real Twitch keys, domain, Vercel deploy) is waiting on the user. Known limitations: (1) WCAG 1.4.10 reflow at 320px / 400% zoom conflicts with the spec's fixed no-scroll stage (noted in responsive.css); (2) WebCodecs decode was verified only in headless Chromium, not Safari or Firefox (crossfade fallback covers them); (3) contrast was checked on placeholder art only, re-check against the real art; (4) `npm audit` reports 3 high findings via @astrojs/vercel -> path-to-regexp (build-time, low exposure; no safe fix yet); (5) nothing is committed or deployed. Sources: SPEC.md (motion/layout), DECISIONS.md (overrides), CONTRACTS.md (module interfaces), ART-BRIEF.md (new art).

## Goal
A full-viewport Astro + TypeScript page with two states and no document scroll. Motion and timings match SPEC 7-9 exactly. Brand is CompHub; the big word is the COMPHUB logo ("Comp" white, "Hub" cyan). A Last Safe live / last-broadcast card sits in section 2. It builds and runs before the real art exists, and deploys to Vercel.

## Phases (parallel only where file ownership does not overlap)
1. [ ] **Scaffold and asset manifest.** Owner: main agent + tdd-guide. Astro (static + one on-demand route), TS, Vitest, Playwright, ESLint/Prettier, `vercel.json`. Manifest picks `public/assets/<name>` if present, else `_placeholder/<name>`; no `camera.mp4` placeholder, so the crossfade fallback runs. Self-host Archivo, Geist, Geist Mono woff2. Gate: build passes; manifest tests pass. Risk: placeholder mounds can hide alpha bugs.
2. [ ] **Tokens, CSS, units, DOM.** Owner: main agent. `src/styles/*`, `src/pages/index.astro`, components. CompHub tokens, `--u`/`--s` per SPEC 3, DOM order per SPEC 4, text minimums and scrim per DECISIONS. Gate: Playwright computed-style checks at 1440x810. Risk: raised text minimums crowd blocks on phones.
3. [ ] **Motion engine** (parallel with 4 and 5). Owner: tdd-guide. `src/motion/{timeline-config,easings,scroll-input,transitions,boot}.ts`. Timelines are data; the engine plays them on WAAPI (fill both, commit then cancel before each run). Big word size = 100vw x 1.04 / W, measured after fonts load and on resize. Gate: unit tests assert every SPEC number (delays, durations, easings, 55 glide keyframes with last = 0, lags both ways, D, 800 ms replay); 100% coverage on timeline-config and easings, 80%+ overall.
4. [ ] **Media** (parallel). Owner: tdd-guide. `src/motion/{camera,mounds-clean}.ts`. mp4box demux, WebCodecs decode, JPEG blob cache at .86, rVFC fallback, then crossfade. Scrub limits per SPEC 6. Gate: pure pixel, frame-index and eviction logic unit tested. Risk: Safari WebCodecs; fallback chain covers it.
5. [ ] **Live card** (parallel). Owner: main agent, then security-reviewer. `src/pages/api/live.ts`, `src/lib/live*.ts`. Pattern from comp landing's `live.ts` (5 s timeouts, partial data, 60 s cache), not copied wholesale. Section 2 card 3 becomes "LIVE / Last broadcast" so the timings stay intact; it opens a `<dialog>`, and the Twitch embed loads only on open. Status text in `aria-live="polite"`. Gate: API tests for live, offline, source down, malformed data. Tokens only in Vercel env.
6. [ ] **Responsive, reduced motion, accessibility.** Owner: main agent, then a11y-architect. SPEC 10 and 11, keyboard triggers, focus order, dialog focus trap, 44px primary targets, contrast 4.5:1+.
7. [ ] **QA.** Owner: e2e-runner. Viewports 320x568 to 2560x1440 (incl. 390x844, 768x1024, 844x390, 1440x810): no horizontal scroll, no overlaps, intro and transition poses at sampled times. Then code-reviewer, typescript-reviewer, security-reviewer.
8. [ ] **Real art swap and launch.** Owner: main agent + doc-updater. Drop in the real files, check first/last camera frames match the plates, Vercel preview, Lighthouse, promote after approval.

## Decisions to confirm
1. **7th letter delay. APPROVED (user): 300 ms.** Delays (letters 1-7 at 0, 100, 270, 240, 200, 370, 300 added to 630 ms). Spec's six values are unchanged; reveal order 1,2,5,4,3,7,6; last letter ends at 1450 ms, matching the scroll unlock. Alternative from the planner changes letters 5 and 6, so it is not used.
2. **Logo in transitions. DECIDED (user): letter drop only.** The existing letter drop and re-rise is the logo transition; "Comp" leaves first, then "Hub". No extra lockup, no new timings.
3. **Card 3 DECIDED (user): it shows the current live stream when one is on, otherwise the latest broadcast.**
4. **Standing go-ahead (user): all proposals accepted; build everything and report when done.** Still not done without asking: deploy, commit/push, real Twitch keys, generating the art.

## Open questions
- Production domain (the Twitch `parent=` value needs it).
- Channels to show besides `thelastsafe`.
- Copy for the title, captions and section 2 (placeholder text lives in `content.ts` until then).
- Who generates the art (see ART-BRIEF.md).
