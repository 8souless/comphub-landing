# How people use Claude Code to make landing pages that do not look like AI slop

Researched 2026-11-26. Sources: Composio "top design skills", Mowgli "Claude Code UI design workflow", pbakaus/impeccable README, jezweb/claude-skills design-loop, VoltAgent/awesome-design-md, getdesign CLI, GitHub star counts via `gh`. Blog claims are marked unverified where only one source says it.

## Landscape (verified via gh, stars as of today)

| Tool | What it is | Stars / licence |
|---|---|---|
| pbakaus/impeccable | Design vocabulary for agents: 24 commands (shape, critique, audit, polish, harden, animate, bolder, quieter, distill, live...), PRODUCT.md + DESIGN.md context files, 62-rule deterministic detector (hook + `npx impeccable detect`) | 117k / Apache-2.0 |
| anthropics/skills (frontend-design) | Baseline skill: forces a stated aesthetic direction, bans Inter/Roboto/Arial, rejects generic card grids | 200k / n/a |
| nextlevelbuilder/ui-ux-pro-max-skill | Design-intelligence skill (styles, palettes, type pairings, UX rules) | 154k / MIT |
| VoltAgent/awesome-design-md + `getdesign` CLI | Library of 83 brand DESIGN.md files (Apple, Linear, Ferrari, PlayStation, NVIDIA...) | 129k / MIT |
| VoltAgent/awesome-claude-design, bergside/awesome-design-skills | More DESIGN.md / SKILL.md packs | 4.7k, 3.8k / MIT |
| Playwright MCP, Chrome MCP, chrome-devtools MCP | Render, screenshot, console, Lighthouse for the loop | n/a |
| Figma MCP, openai figma-implement-design | Reference-to-code when a Figma file exists | n/a |

Key finding: skills set taste, but nothing in the tooling verifies taste. Playwright "verifies nothing about taste on its own" (Composio). The winning setups chain a taste layer + a written DESIGN.md + a rendered-screenshot critique loop with a hard cap.

## The 8 most effective workflows, ranked

### 1. DESIGN.md as persistent source of truth, plus a skill as taste layer
How: write or adopt a DESIGN.md (tokens, type scale, components, do/don't), tell CLAUDE.md "read DESIGN.md before any UI", then run frontend-design or Impeccable on top. Tokens are mapped to CSS variables once, then no inline hex.
Uses: `npx getdesign add <slug>`, `/impeccable init` (PRODUCT.md) and `/impeccable document` (DESIGN.md), frontend-design skill.
Avoid: vague adjectives ("modern, clean"). Name typefaces, hex values, and layout decisions. Avoid skipping token mapping (early screens look right, later ones drift).

### 2. Render-critique-fix screenshot loop with a cap
How: build, serve, screenshot at 390 and 1440 (plus 768), produce a table of differences versus target, fix, repeat. Cap automated rounds at 3 then a human checkpoint (Mowgli). Score each round on a rubric so progress is measurable.
Uses: Playwright MCP / chrome-devtools MCP `take_screenshot`, Impeccable `critique` (scored) and `audit` (P0-P3), design-loop skill (jezweb) for desktop + mobile captures.
Avoid: single-viewport checks, unbounded loops, "looks good" with no rubric, reviewing from code instead of pixels.

### 3. Reference teardown before any code
How: collect 3-5 reference sites/screens, screenshot them, have Claude write a structured teardown (type scale, grid, section rhythm, motion, imagery treatment, what makes it feel expensive). Teardown becomes the target the build is diffed against.
Uses: browser MCP screenshots, DESIGN.md from awesome-design-md as a pre-made teardown, Figma MCP when a file exists.
Avoid: "make it like X" with no extracted specifics; copying brand identity (the awesome-design-md files are inspiration, not official systems).

### 4. Shape/plan first (inventory states, compare 3 directions, then choose)
How: in plan mode, list screens and states, generate three distinct visual directions (type, palette, density, layout), pick one, write the rules (tokens, ban list, required states, screenshot definition-of-done) into CLAUDE.md or `.claude/rules/`. Then install the generic skill so it fills gaps without overriding the direction.
Uses: `/impeccable shape`, planner agent, plan mode, `/plan`.
Avoid: letting the skill's default aesthetic win over your direction; happy-path-only design.

### 5. Deterministic anti-slop detectors as hooks and CI gates
How: run Impeccable's detector as a PostToolUse hook on UI file edits and `npx impeccable detect <url|dir>` in CI/scripts (exit code 2 = findings). Add project-specific ban list (purple-blue gradients, nested cards, gray text on color, emoji icons above headings, Inter-only).
Uses: `npx impeccable install` (offers the hook), custom hookify rules, axe/Lighthouse via chrome-devtools MCP.
Avoid: relying on the LLM to police itself; treating detector pass as design quality (it only catches known tells).

### 6. Asset-first generation (images/video before layout)
How: write an art brief with exact sizes, framing, alpha, palette; generate stills and clips; gate them (resolution, crop safety, palette match, contrast under text) before building layout around them. Real photography/renders carry premium feel; CSS decoration does not.
Uses: image tools (Higgsfield, Krea, fal-ai media skill), image-to-video (Kling), ffmpeg for posters/compression, asset manifest.
Avoid: building layout on placeholders then dropping in mismatched art; AI images with baked text or wrong aspect ratios; huge unoptimized video.

### 7. Live in-browser variant iteration
How: element-level iteration on a running dev server: pick an element, generate variants, accept one back to source. Good for fine polish of a section after the structure is right.
Uses: `/impeccable live` (works with Astro), Chrome extension overlay for detector findings.
Avoid: using it on unfamiliar repos (its Apply path can invoke the CLI with permissions relaxed; README warns about this); using it before the system is settled.

### 8. Multi-agent roles (generator / evaluator / reviewer) in parallel
How: planner writes spec and rubric; generator builds; evaluator drives the live app with Playwright and scores; a11y and security reviewers run in parallel at the end. GAN-style harness keeps the generator from grading itself.
Uses: ECC gan-planner / gan-generator / gan-evaluator, a11y-architect, typescript-reviewer, code-reviewer, accessibility skill.
Avoid: the same agent building and judging; unscoped parallel agents that edit the same files; orphaned background agents.

## Failure modes seen across sources
1. Generic "AI look" from vague prompts and blocklist-only skills (frontend-design bans fonts but gives no judgment).
2. Drift across sessions: no persistent tokens/rules file.
3. Happy-path only: missing loading/empty/error/focus states.
4. Building the whole page in one shot, so the diff against target is unreadable. Build one section at a time.
5. Desktop-only verification.
6. Unbounded revision loops, or loops with no human checkpoint.
7. Stacking 5+ skills with conflicting aesthetics (Apple minimal vs cyber neon). One direction wins, written in DESIGN.md.
8. Placeholder art shipped or layout designed around art that later changes.
9. Motion bolted on last without reduced-motion handling or performance budget.

## Recommended "anti-ugly" loop for CompHub

Context: dark cinematic esports landing, Astro + TS, Embers Foundry motion spec, existing docs (SPEC, ART-BRIEF, ASSETS, DECISIONS) and `DESIGN.apple.md` (installed as reference, not the identity). Hard rule: DESIGN.md (ours) wins over any skill or reference.

**Gate 0. Intake and direction (plan mode).**
1. Confirm goal/audience in docs; list sections and states (hero, section 2, live card: loading, offline, live, error, reduced-motion).
Gate: written one-paragraph direction + ban list approved by the user.

**Gate 1. Reference teardown.**
2. Pick 3-5 references (e.g. Apple tiles for rhythm, PlayStation/NVIDIA/Ferrari DESIGN.md for dark-cinematic tone, plus 1-2 esports sites). Screenshot at 1440 and 390. Write `docs/research/teardown.md`: type scale, grid, section rhythm, imagery, motion, what NOT to copy.
Gate: each reference yields at least 5 concrete, numeric takeaways.

**Gate 2. DESIGN.md (ours).**
3. Merge existing CompHub tokens (black base, cyan `#19d3ff`, amber `#ffb547`, Archivo/Geist/Geist Mono) with chosen Apple/other rules into `DESIGN.md` using the getdesign frontmatter schema. Include type scale, spacing, one-accent rule, button grammar, motion tokens, imagery rules, ban list. Run `/impeccable document` to reconcile; add "read DESIGN.md before UI" to CLAUDE.md.
Gate: no inline hex in CSS (grep check); tokens compile to CSS variables.

**Gate 3. Asset gate BEFORE code.**
4. For each ART-BRIEF row: generate, then check size/aspect, alpha edges, palette match to tokens, text-safe areas (contrast of headline over image >= 4.5:1 or 3:1 large), file weight budget, poster frame for each video.
5. Record pass/fail in `docs/ASSETS.md`. Placeholders allowed only if marked and sized identically.
Gate: all hero + section 2 assets pass, or the layout is explicitly blocked.

**Gate 4. Build (one section at a time, TDD).**
6. tdd-guide: tests first (SPEC timings asserted). Build hero, then section 2, then live card, each against the teardown target. Run `npx impeccable detect src` after each section (hook on edit). Zero detector findings or documented exceptions.
Gate: unit tests pass, build green, detector clean.

**Gate 5. Render-review loop with scoring (max 3 rounds per section, then human).**
7. Playwright screenshots at 390, 768, 1440 (hero at t=0, mid-transition, settled; reduced-motion on/off). An evaluator agent (not the builder) scores 0-5 on:
 - Hierarchy and focal point
 - Typography (scale, tracking, line length)
 - Color/contrast discipline (one accent, no gradient clichés)
 - Spacing rhythm and alignment
 - Imagery quality and crop
 - Motion polish and restraint
 - Responsiveness
 - Distinctiveness (does it avoid every ban-list item; would it pass as a real studio's work)
 Pass = every axis >= 4 and total >= 32/40. Output a diff table (observed vs DESIGN.md/teardown), fix top 3 issues, re-render.
8. Run `/impeccable critique` and `audit`; also Lighthouse and axe via chrome-devtools MCP (a11y >= 95, LCP budget).
Gate: pass score at all three widths, or escalate to the user after round 3.

**Gate 6. Polish and review.**
9. `/impeccable polish` and `harden` (overflow, long names, offline live card, error states); make-interfaces-feel-better pass (hit areas, focus rings, press states, text wrapping).
10. Parallel reviewers: code-reviewer, typescript-reviewer, security-reviewer (the `/api/live` route), a11y-architect. Fix CRITICAL/HIGH.
11. Final screenshots into `docs/research/` for the record; user approval before any commit or deploy.

Quick rules: one direction in DESIGN.md; evaluator never equals builder; max 3 loop rounds; never ship placeholders; always check 390px.
