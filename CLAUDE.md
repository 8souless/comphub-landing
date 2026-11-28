# CompHub landing (Embers Foundry motion)

One-line goal: a cinematic two-state CompHub landing page (hero, then section 2) with a live Twitch / last-broadcast card for The Last Safe, built on the Motion Sites "Embers Foundry" motion spec.

## Stack
- Framework / language: Astro + TypeScript (static, one on-demand route `/api/live`), vanilla TS hero engine on the Web Animations API (no React); GSAP 3.15 (ScrollTrigger + SplitText, free licence) as a lazy chunk for the acts below the hero, loaded on `comphub:release` (`src/motion/scroll-acts.ts`, `src/motion/effects/`)
- Styling: plain CSS with tokens; fonts Archivo (display), Geist (text), Geist Mono (data), self-hosted via fontsource
- Tests: Vitest (unit) + Playwright (e2e)
- Package manager: npm
- Deploy: Vercel (do not deploy without the user's approval)

## Commands
- Install: `npm install`
- Dev server: `npm run dev`
- Test: `npm test` (unit), `npm run test:e2e` (Playwright)
- Build: `npm run build`

## Structure
- `src/motion/`: scroll-acts.ts + effects/ (GSAP, post-release only), timelines (data), easings, scroll input, transitions, camera, mounds clean-up
- `src/pages/`, `src/components/`, `src/styles/`, `src/content/content.ts` (all copy)
- `src/pages/api/live.ts` + `src/lib/live*.ts`: Twitch / tournaments data
- `public/assets/`: art (`_placeholder/` until the real art exists), `public/fonts/`
- `docs/SPEC.md` source of truth for motion; `docs/DECISIONS.md` overrides it; `docs/CONTRACTS.md` module interfaces; `docs/PLAN.md`; `docs/ART-BRIEF.md`; `docs/SOURCE-AUDIT.md`

## Done means
- Tests pass, coverage 80%+ for new code; every SPEC timing asserted by a unit test
- Build succeeds with no type errors
- Reviewed with code-reviewer, typescript-reviewer, security-reviewer and a11y-architect

## Boundaries
- Do not change files outside this folder. `C:\Users\chahb\Documents\comp landing` is read-only reference.
- Do not add dependencies without checking existing ones first.
- Never commit `.env` files or secrets. Twitch keys live in Vercel env only.
- Do not deploy, commit or push without the user's approval.
