# CompHub Landing Page: Design Rulebook

Status: enforceable. Reviewer agents score against section 9 (0-100). Mode: Persuade (Impeccable terms). Direction: dark, cyan accent, Archivo display + Geist body.

Sources (researched 2026-11-25):
- Anti-slop ban list and field guide: https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list
- 2389-research landing-page-design skill: https://raw.githubusercontent.com/2389-research/landing-page-design/main/skills/SKILL.md
- GitHub repos found via `gh search repos`: nextlevelbuilder/ui-ux-pro-max-skill, jhuse25/anti-slop-design-skills, claudiusararu/unslop-ui-skill (~100 AI design tells), lidge-jun/noslopdesign, dgylayse/anti-slop-design-skills, mah-claude/anti-slop-website-prompts, eid0lon/zero-slop. Also impeccable.style (detector of code/rendered page/DESIGN.md).
- Installed skills extracted: impeccable (mode model, "brief wins", craft floor), frontend-design-direction (state contract, rendered finish gate), make-interfaces-feel-better, design-system (10-dimension audit + slop mode), motion-foundations, motion-patterns. `taste` is a video/angelcore skill; only its "decide direction first, one accent per shot, coherence beats novelty" principles apply.
- Esports references: agency roundups (seahawkmedia, muffingroup) and third-party DESIGN.md analyses of VALORANT. Evidence is opinion-grade; no first-party Riot/FACEIT/BLAST/ESL type specs were found. Treat as direction, not fact.
- Apple HIG: the buttons page could not be fetched (page body not returned). Values in section 5 are from prior knowledge of the HIG (44x44 pt minimum target, one prominent button per context, verb labels, distinct states). Verify against developer.apple.com/design/human-interface-guidelines before citing.

---

## 1. Why pages read as "AI slop" (the thesis)

Models output the statistical average of landing pages. Slop is not one flaw; it is the **combination** of default choices: purple/blue gradient + Inter for everything + centered hero + three equal cards + glow everywhere + fade-up on every element + "empower/unlock/leverage" copy + placeholder proof. The cure is commitment: one direction, specific content, varied rhythm, real product evidence.

Esports adds its own slop: neon-on-black with glow on every edge, slanted "tech" fonts at all sizes, fake-grit textures, skull/flame/crosshair clip-art, stock gamer photos, "DOMINATE / ELEVATE YOUR GAME" copy, cut-corner polygon frames everywhere. Elite sites (VALORANT-style) do the opposite: near-black base, one signal color, condensed display type used big and sparingly, dense honest data, real product/match imagery.

## 2. Banned patterns (hard fails, each costs points)

Visual
1. Purple-to-blue or cyan-to-purple gradients as brand. Cyan is a flat accent, not a gradient partner.
2. Gradient headline text (max zero on this page).
3. Glow: no `box-shadow`/`text-shadow` glow on text, cards, or buttons. At most one glow element on the entire page (the live indicator dot).
4. Glassmorphism panels with backdrop-blur on every card. Max one translucent surface (the sticky nav).
5. Same radius everywhere. Radius is role-based (section 4).
6. Animated rainbow/gradient borders, glow rings under buttons, floating decorative blobs/shapes.
7. Side-stripe colored `border-left` on cards as the accent trick.
8. Heavy drop shadows on flat dark cards (use 1px border + subtle surface step).
9. Stock gamer photos, emoji as icons, mixed icon sets. One icon set, one stroke weight.

Typography
10. Inter/Roboto/system stack as display. Display = Archivo (condensed/expanded axis used deliberately), body = Geist.
11. Display text below 32px, or body below 16px.
12. Headline wrapping to 5+ lines; all-caps paragraphs; wide tracking on body.
13. Title Case everywhere. Use sentence case; caps only for eyebrows/labels/badges (max ~3 words).
14. Uniform weights. Hierarchy must use at least three weights.
15. Prompt-like or abstract headlines ("Elevate your competitive journey").

Layout
16. Three identical cards in a row as the main section device. Use asymmetric spans (7/5, 8/4), a bento, or a list/table.
17. Centered hero stack with centered gradient blob behind it. Hero is left-aligned with product evidence on the right (60/40 or 7/5).
18. Identical section padding and identical divider rules between all sections.
19. Equal-weight CTAs. One primary per viewport.
20. Cards inside cards; cards on everything. Card = grouping only.
21. Full-height mobile hero (cap at 80svh so next content peeks).

Content
22. Filler verbs: empower, leverage, unlock, elevate, supercharge, seamless, next-level, revolutionary, game-changing.
23. Lorem ipsum, "John Doe", round-number fake stats, fake logos, invented testimonials or tournament data. Partners and stats must be real or omitted.
24. Throat-clearing intros ("In today's competitive landscape...").
25. Slogans without explanation.

Motion
26. Fade-up on every element; more than one parallax; endless pulses/bounces; animated gradient backgrounds.
27. `transition: all`; animating width/height/top/left; default `ease`/linear.
28. Scroll-jacking; autoplay video with sound; spinner-only loading.
29. Ignoring `prefers-reduced-motion`.

## 3. Positive direction ("what elite looks like")

- Direction in one line: "Broadcast-desk precision." Calm near-black canvas, one cyan signal, hard typographic hierarchy, data that looks like it came off a stats desk.
- Memorable detail (one only): the live/desk status strip, a single-line monospaced ticker row (Geist Mono) showing real next-match times in the visitor's local time zone. Everything else stays quiet.
- Evidence over decoration: every section shows a real thing (a tournament card, a map, a bracket, a desk view). If a section has no real artifact, cut or shrink it.
- Density with order: esports audiences scan schedules and results. Use tables/lists with tabular numerals, not oversized cards.
- Restraint: cyan appears on primary CTA, live indicator, active states, one key figure per section. Never as large fills.

## 4. Tokens (CSS custom properties)

Color (dark only, WCAG AA verified on body text; adjust once real brand values exist)
```
--bg-0:#07090C;      /* page */
--bg-1:#0C1015;      /* section alt */
--surface-1:#11171E; /* cards */
--surface-2:#18212B; /* raised/hover */
--line:#1F2A36;      /* 1px borders */
--text-0:#F2F5F8;    /* headings */
--text-1:#B4BFCB;    /* body (>=7:1 on bg-0) */
--text-2:#7C8998;    /* meta, >=4.5:1 on bg-0 only at 14px+ */
--accent:#22D3EE;    /* cyan, primary CTA fill, live dot, links */
--accent-ink:#031014;/* text on accent fill */
--accent-dim:#0E7490;/* pressed/secondary line */
--danger:#F43F5E; --ok:#34D399;  /* status only, never decorative */
```
Rules: 60-30-10 (neutrals / surfaces / accent under 10% of pixels). Neutrals are slightly cool-tinted, never pure #000/#FFF.

Spacing (4px base, 8pt rhythm)
```
--s-1:4 --s-2:8 --s-3:12 --s-4:16 --s-5:24 --s-6:32 --s-7:48 --s-8:64 --s-9:96 --s-10:128
```
- Section vertical padding (desktop / mobile): hero 128/80; content sections 96/64; FAQ and partners 80/56; footer 64/48. Vary on purpose (rule 18).
- Gutter 24 desktop, 16 mobile. Max content width 1200; text measure 60-68ch; hero headline measure up to 14 words.
- 12-column grid, 24 gutter. Allowed spans: 7+5, 8+4, 6+6, 4+4+4 (only for tiny items such as map chips), full.

Type scale (ratio ~1.25, fluid via clamp)
| Role | Font | Size (desktop / mobile) | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Display (hero H1) | Archivo | 72-88 / 40-48 | 800 | 0.98-1.02 | -0.02em |
| H2 section | Archivo | 44-48 / 30-32 | 700 | 1.05 | -0.015em |
| H3 card | Geist | 22 / 20 | 600 | 1.25 | -0.005em |
| Lead | Geist | 20 / 18 | 400 | 1.5 | 0 |
| Body | Geist | 17 / 16 | 400 | 1.55 | 0 |
| Small/meta | Geist | 14 | 500 | 1.4 | 0.01em |
| Eyebrow/label | Geist Mono or Archivo caps | 12-13 | 600 | 1.2 | 0.08em, caps |
| Numerals | Geist Mono/tabular | any | 500 | 1 | `font-variant-numeric: tabular-nums` |

Text: `text-wrap: balance` on headings, `pretty` on short body. Font smoothing antialiased. Max 2 families + mono.

Radius by role: buttons 10, inputs 10, cards 14, media 14, chips/pills 999, nav 0 (full-bleed). Nested: outer = inner + padding (concentric).
Shadow: none on cards; one soft layered shadow only on menus/popovers. Separation = 1px `--line` + surface step.
Image outline: `outline:1px solid rgba(255,255,255,.08); outline-offset:-1px`.

## 5. Button spec (Apple HIG-informed; verify HIG, see sources)

- Hierarchy: one **Primary** per viewport, one **Secondary**, then **Tertiary/text link**. Never two primaries side by side.
- Primary: fill `--accent`, text `--accent-ink`, weight 600, 16px Geist, height 48 (desktop) / 52 (mobile hero), padding-x 24, radius 10. No gradient, no glow.
- Secondary: transparent, 1px `--line` -> `--text-1` on hover, text `--text-0`, same height.
- Tertiary: text + arrow, underline offset on hover, 44px hit area.
- Hit target: minimum 44x44 CSS px (HIG 44 pt; WCAG 2.2 AA minimum 24, we exceed). Expand with pseudo-element for icon buttons; targets must not overlap. 8px minimum gap between adjacent buttons.
- Labels: verb + object, sentence case, 1-3 words ("See tournaments", "Join the desk", "Watch live"). No "Click here", "Learn more", "Get started" unless nothing more specific exists.
- States (all required): rest, hover (fill lightens 8%, 120ms), focus-visible (2px `--accent` ring, 2px offset, never removed), active (`scale(.97)`, 80ms), disabled (40% opacity, `aria-disabled`, no pointer), loading (inline skeleton/label swap, width locked).
- Transition: `transition-property: background-color, border-color, transform, color; duration 120-150ms; ease-out`. Never `all`.
- Icons in buttons: 16-20px, optically aligned, 8px gap, decorative `aria-hidden`.
- Materials (HIG): at most one translucent layer (sticky nav, 72% bg + blur 12px + 1px bottom line). Content never sits on blurred imagery with text contrast under 4.5:1.
- Motion (HIG-style): purposeful, interruptible, quick (see section 7).

## 6. Section order for the CompHub page

Narrative arc: claim -> what it is -> proof of activity -> how it's used live -> breadth -> objections -> trust -> action.
Each section: one job, one primary artifact, one H2 (<=8 words), at most 1 short paragraph (<=40 words) above the artifact.

| # | Section | Job | Layout and artifact | CTA |
|---|---|---|---|---|
| 0 | Nav (sticky, 64px) | Orient | Logo left, 4 links, 1 Primary right (compact) | "Join CompHub" |
| 1 | Hero | State what CompHub is in one sentence and prove it is live | 7/5 split, left-aligned. H1 + 1 lead line + Primary + Secondary. Right: real product artifact (live match/tournament card or desk screenshot). Below: live ticker strip (next 3 events, local time). Proof line with real numbers only | Primary "Join CompHub", Secondary "See tournaments" |
| 2 | What CompHub is | Define product and audience | 4/8 asymmetric: left H2 + paragraph; right 3 capability rows (list with mono index 01/02/03, not cards) | Tertiary link |
| 3 | Tournaments from WZLabs | Show real inventory and credit the source | Table-like list or bento (1 large featured + stacked compact rows): name, format, date/time (local), status chip, prize if real. "Powered by WZLabs" attribution line with mark. Real data or clearly labeled sample, never invented | Secondary "All tournaments" |
| 4 | Desk / live | Show the experience during a match | Full-width product visual (desk/live view screenshot or short muted loop <=6s, poster fallback) with 3 numbered annotations. 8/4 caption column. Live dot + status text | Primary repeat "Watch live" (only if live is real) |
| 5 | Maps | Show breadth/competitive depth | Horizontal strip or 2x4 grid of map tiles with real map art/overlays, name, pool status. Varied tile spans (feature 2 tiles). Tabular stats if available | Tertiary |
| 6 | FAQ | Remove objections | 6-8 items, native `<details>`/accessible accordion, 7/5 split with H2 left and list right. Questions written as users ask them; answers <=50 words | Tertiary "Contact" |
| 7 | Partners | Trust | Single-row, grayscale monochrome real logos, uniform optical height, no boxes. WZLabs first. Omit section if logos are not confirmed | None |
| 8 | Final CTA | Close the loop | Echo hero claim in different words, 1 Primary + 1 Secondary, full-bleed `--bg-1`, generous padding (128). No new information | Primary "Join CompHub" |
| 9 | Footer | Utility | Brand block widest (5 cols) + 3 link columns; legal; WZLabs credit; social. Small 14px | None |

Vertical rhythm: 1 hero (dense, 128), 2 airy (96), 3 dense table (96), 4 full-bleed (0-px side padding for media), 5 compact (80), 6 narrow (80), 7 small (56), 8 airy (128), 9 compact (64). Backgrounds alternate `--bg-0` / `--bg-1`; no horizontal rules between sections.

Responsive: single column <768, nav collapses to a sheet with 44px rows, hero artifact moves below CTAs, tables become stacked rows with the same data order, tickers scroll-snap horizontally. No horizontal page scroll at 320px.

## 7. Motion rules (from motion-foundations / motion-patterns)

- Motion must guide attention, communicate state, or preserve spatial continuity; otherwise remove.
- Tokens: durations instant 80 / fast 180 / normal 350 / slow 600 ms; easing smooth `cubic-bezier(.22,1,.36,1)`; distances 4/8/16/24/48. Hardcoded values in components are forbidden; read from tokens.
- Animate `transform` and `opacity` only. Enter: opacity + 8-16px translateY. Exit shorter than enter (~150ms).
- Scroll reveal: at most the hero artifact and section artifacts, `once: true`, stagger 50-100ms. Never on body text paragraphs.
- Live indicator may pulse only while status is live; stop otherwise.
- `prefers-reduced-motion`: remove transforms, opacity-only <=200ms, stop any loop video.
- Initial states must match server render (no hydration flash). Content is visible without JS.

## 8. Do / Don't examples

| Don't | Do |
|---|---|
| "Elevate your competitive journey with seamless tournaments" | "Every WZLabs tournament, one schedule, in your time zone." |
| Centered H1 over a purple-cyan blob + 3 identical feature cards with emoji | Left H1, right live match card, ticker with next 3 starts |
| Glowing cyan text and borders everywhere | Flat cyan only on primary button, live dot, focus ring, one stat |
| 4 equal cards of fake stats "10K+ players" | 3 real figures in mono tabular numerals with source and date, or no stats |
| Logo wall of fake brands | WZLabs plus confirmed partners, grayscale, or omit section |
| "Get Started" / "Learn More" | "Join CompHub" / "See tournaments" |
| Fade-up on every element at 600ms | One staged reveal of the hero artifact, 350ms smooth, once |
| Skull/crosshair clip-art, slanted fonts at all sizes | One condensed Archivo display, hard grid, map art as the only imagery |
| Hover-only info | Same info reachable by keyboard and touch |
| `transition: all .3s ease` | `transition: background-color 150ms ease-out, transform 150ms ease-out` |

## 9. Review checklist (score 0-100; reviewer agent applies this)

Score each line; sum to 100. Any "Blocker" failure caps the total at 69.

A. Slop absence (25)
- A1 (5) No banned item from section 2 present (each hit -2, min 0)
- A2 (5) No slop fingerprint combination (gradient+Inter+centered hero+3 cards, glow everywhere)
- A3 (5) Copy has no filler verbs, no throat-clearing, headlines concrete
- A4 (5) No fabricated proof (stats, logos, testimonials, tournament data)  [Blocker]
- A5 (5) Imagery is real product/map/match; no stock or clip-art

B. Hierarchy and layout (20)
- B1 (5) Section order and jobs match section 6; each section has one artifact
- B2 (5) Asymmetric spans and varied rhythm (padding, backgrounds); no identical card grids
- B3 (5) Above-the-fold shows product, claim, one dominant CTA
- B4 (5) Grid, gutters, measure, and max width follow tokens

C. Typography (10)
- C1 (4) Archivo display / Geist body, scale and weights follow section 4, >=3 weights
- C2 (3) Sentence case, caps only on labels, no orphan/5-line headlines (balance applied)
- C3 (3) Tabular numerals for times/figures

D. Color and materials (10)
- D1 (4) Accent used <10% of pixels, only in sanctioned places
- D2 (3) AA contrast met everywhere (body >=4.5:1), no pure black/white
- D3 (3) Radius by role, concentric nesting, no stray shadows/glass/glow

E. Buttons and interaction (15)
- E1 (4) One primary per viewport, hierarchy primary/secondary/tertiary
- E2 (4) Targets >=44x44, 8px gaps, labels verb-led
- E3 (4) All states present incl. visible focus ring  [Blocker if focus removed]
- E4 (3) No `transition: all`; interactions work without hover

F. Motion (5)
- F1 (3) Purposeful, token-based, transform/opacity only, once-only reveals
- F2 (2) Reduced-motion honored; content visible without JS/animation  [Blocker if absent]

G. Accessibility and responsiveness (10)
- G1 (3) Landmarks, heading order, alt text, accordion keyboard operable
- G2 (4) Verified at 375, 768, 1440; no horizontal scroll; text never clipped
- G3 (3) Loading/empty/error/partial states for live data (tournaments, ticker)

H. Craft and performance (5)
- H1 (2) Images sized/lazy, LCP asset prioritized, fonts subset with `font-display: swap`
- H2 (3) Polished details: image outlines, optical icon alignment, consistent icon set

Verdict bands: 90-100 ship; 80-89 fix listed items; 70-79 rework sections; <70 or any Blocker redo. Reviewer must cite file/line and a screenshot per viewport (rendered evidence, per the frontend-design-direction finish gate), and report untested items as untested rather than passing.

## 10. Open items for the team

- Confirm real data: WZLabs tournament feed, partner logos and permission, numbers for the hero proof line. Until then use clearly labeled sample data in dev only.
- Confirm Archivo axes (width/weight) and Geist Mono availability and licensing for self-hosting.
- Verify Apple HIG button/target values against the live HIG page (fetch failed during research).
- Esports reference analysis is opinion-grade; capture screenshots of valorant.com/en-us, faceit.com, blast.tv, esl.gg, and apexlegends.com for a one-time visual benchmark before final art direction.
