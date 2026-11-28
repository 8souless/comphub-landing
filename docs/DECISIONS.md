# Decisions

Record each decision with the date and the reason, so future sessions don't re-open it.

| Date | Decision | Why |
|------|----------|-----|
| 2026-11-25 | Page is the CompHub landing page (not Warzone-specific branding). The Embers Foundry spec supplies the motion and layout. | User answer at intake |
| 2026-11-25 | The Last Safe are Twitch streamers in partnership with CompHub and host the tournaments. WZLabs is where tournaments are posted; the page is partly their page too. | User answer at intake |
| 2026-11-25 | Restyle with CompHub's brand, not the Embers Foundry forge look. Motion, timings and layout from the spec stay; the forge scene art, copy and name get replaced. | User answer at intake |
| 2026-11-25 | Generate new CompHub art (plates, mounds, cards, camera clip). Brief in `docs/ART-BRIEF.md`. | User answer at intake |
| 2026-11-25 | The big word is "COMPHUB" (7 letters). The spec's letter timings cover 6 letters, so a 7th delay must be defined in the planning phase and unit-tested. | User answer at intake |
| 2026-11-25 | Fonts, agreed by the typography, brand and accessibility specialists after two rounds: Archivo (self-hosted variable woff2, wdth 62-125, wght 300-600, `font-display: swap`, preload) for the big word, hero title, section titles and caption numbers only. Geist 400/500/600 for body, nav and labels (replaces the spec's Onest). Geist Mono for short data only (dates, prize, slots, LIVE tags). Max 3 families. | Delegated by user to the specialists; Geist has no width axis, so only Archivo can make the wide big word |
| 2026-11-25 | Sizing and accessibility rules: big word font-size = 100vw x 1.0 / W (the factor applies to the unscaled width, before the spec's scaleX(1.05) widens the word; 1.04 overflowed the right edge by 7%; W measured after `document.fonts.ready` and on resize, no px minimum); big word `aria-hidden` with the hero title as the real h1; intro waits on `document.fonts.load()` with a short timeout. Text minimums raised from the spec's 11px: paragraphs 16px, nav and captions 14px (captions 13px only if non-essential at 4.5:1 over a scrim); small uppercase tracking +0.04 to 0.08em; targets 44px for primary buttons and nav; top scrim stays >= .72 behind title and nav; live status in an `aria-live="polite"` text region. | Accessibility and typography specialists |
| 2026-11-25 | Closed: the big word is the CompHub logo ("Comp" white, "Hub" cyan), so it follows the lockup, not plain caps. The logo may also be used in the page transitions. How the transition uses it is decided in the planning phase and must stay within the spec's timings. | User answer: "It, however, is the logo, so you can use it for transitions." |
| 2026-11-25 | 7th COMPHUB letter delay is 300 ms (added to the 630 ms base). The spec's six delays stay unchanged; letters appear in the order 1,2,5,4,3,7,6 and the intro still ends at 1450 ms. A unit test asserts it. | User answer: "Approve 300 ms" |
| 2026-11-25 | Card 3 in section 2 shows the current live stream when a channel is live, otherwise the latest broadcast. | User answer |
| 2026-11-25 | Standing go-ahead: all proposals accepted, build through to the end and report when done. Deploy, commit/push, real Twitch keys and generating the final art stay out of scope. | User: "auto accept all the proposals... Just tell me when everything is done." |
| 2026-11-25 | Logo in transitions: the existing letter drop and re-rise is the logo transition ("Comp" leaves first, then "Hub"). No extra COMPHUB lockup in section 2, so no new timings. | User answer: "Letter drop only" |
| 2026-11-25 | One section must show The Last Safe's latest broadcast, or the live stream when a tournament is live. Reuse the `/api/live` pattern from comp landing (read-only reference). | User answer at intake |

## CompHub rebuild (2026-11-25)
- Architecture: fixed two-state stage, then `html.is-released` switches to normal document scroll (Lenis, `?lenis=0` kill switch) through acts desk, maps, teams, faq, partners and footer.
- Art: shipped CompHub assets reused (doors, rooftop, film as all-intra camera clip, Operator cut-out via rembg, desk TV, chibi, cards, maps, teams).
- Maps: images reused from the original site; licence risk accepted by the user, revisit before public launch.
- Known: desktop Lighthouse best-practices 92 because SPEC requires `object-fit: fill` on `.mounds`; mobile LCP 3.5 s (no responsive images yet).

## Rulebook re-theme and GSAP (2026-11-25)
- Re-themed to `docs/research/design-rules.md` (flat cyan accent, role-based radii, no glass except the sticky nav, no glow except the live dot). Old token and class names remain as aliases.
- Page order: nav, hero stage, What is, Tournaments, Desk, Maps, FAQ, Partners, Final CTA, footer. The Teams act, team logos and tournament history are removed: teams that have played are not shown (user rule).
- GSAP 3.15.1 (core, ScrollTrigger, SplitText) is now used for the acts below the hero. It is "free to use", not open source (gsap.com/standard-license); revisit if the terms change. Loaded as a lazy chunk on `comphub:release`, reverted on `comphub:unrelease`, built only under `prefers-reduced-motion: no-preference`. Hero stays on the WAAPI engine. Four effects only: section-artifact reveal (once), masked SplitText line reveal on H2, one desk-image parallax (desktop), rail progress fill. Firefox/WebKit CSP behaviour of GSAP's `cssText` writes is untested.
- The hero stage's Section2 id is now `stage-tournaments` so `#tournaments` is the Tournaments act.
