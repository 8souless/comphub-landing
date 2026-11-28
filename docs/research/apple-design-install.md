# Apple DESIGN.md install record

Date: 2026-11-26

## Source
- Repo: https://github.com/VoltAgent/awesome-design-md (verified with `gh api`)
- Stars: 129,143 | License: MIT | last push 2026-10-28
- Catalog: https://getdesign.md (Apple page: https://getdesign.md/apple/design-md), 83 brand files
- CLI: npm package `getdesign` 0.6.26, MIT, repo VoltAgent/awesome-design-md, last published 2026-10-12, bin `getdesign`
- Other candidates seen and not used: HU-UH/awesome-design-md (489 stars, Chinese copy), VoltAgent/awesome-claude-design (4.7k), bergside/awesome-design-skills (3.8k). VoltAgent is the real, popular one.
- Caveat from the repo: files are independent analyses of public sites, inspiration only, not official Apple design systems.

## Pre-install inspection
- Read repo README and the npm README (`npm view getdesign readme`). Documented usage: `npx getdesign add <slug>`; `--out <path>` custom path; `--force` to overwrite; if a DESIGN.md exists the CLI otherwise writes to a nested folder.
- `npm pack getdesign@0.6.26` into the scratchpad (not the project), listed contents, read `src/cli.mjs`. No child_process/exec/spawn. Only network call besides the template: an anonymous telemetry POST (brand, cliVersion, node version, platform) to getdesign.md/api/cli/downloads, disabled by `GETDESIGN_DISABLE_TELEMETRY=1`. `package.json` has no install/postinstall scripts (scripts: dev, prepack, sync-templates).

## Commands run (from the comphub project root)
```
npm view getdesign name version license repository.url maintainers dist.tarball scripts bin dependencies
npm view getdesign readme
npm pack getdesign@0.6.26        # in the scratchpad, inspection only
GETDESIGN_DISABLE_TELEMETRY=1 npx --yes getdesign@0.6.26 add apple --out ./DESIGN.apple.md
```
No global install. No `DESIGN.md` existed, and none was created or overwritten. Pinned version used rather than `@latest`.

## Installed
- `DESIGN.apple.md` (37,096 bytes) at the project root. YAML frontmatter (colors, typography, rounded, spacing, components) plus sections: Overview, Colors, Typography, Layout, Elevation, Shapes, Components, Do's and Don'ts, Responsive, Iteration Guide.
- Nothing was wired into CLAUDE.md. Treat it as a reference input to our own `DESIGN.md`, not as the identity.
- Gap in the source: no motion section, no form/error states, no blur token value.

## Digest: Apple rules relevant to a dark cinematic esports landing

Use the principles, not the literal Apple look (no Apple blue, no SF Pro dependency). CompHub keeps its cyan/amber accents and Archivo/Geist.

**Type**
- Display weight 600 (not 700, never 500). Ladder is 300/400/600/700.
- Display sizes get negative tracking (-0.28 to -0.374px at 17px+; ~-0.01em extra when substituting Inter-like fonts). Never tighten at 12px or below.
- Hero 56px / lh 1.07; section head 40px / lh 1.10; tagline 21px; body 17px / lh 1.47 (not 16px); caption 14px; nav 12px.
- Weight 300 only for rare large airy leads. Hero shrinks 56 -> 40 (1068px) -> 34 (640px) -> 28 (419px).
- If SF Pro unavailable use a close substitute; for us Archivo display + Geist text, same scale logic.

**Buttons**
- One accent colour for every interactive element, no second accent. (Adapt: our accent is cyan, amber reserved for secondary light.)
- Primary: full pill, 11px x 22px padding, text 17px. Secondary: ghost pill with 1px accent border. Utility: 8px radius dark rectangles. Floating circular 44px translucent buttons over imagery.
- Press state `transform: scale(0.95)`; focus ring 2px solid. Min touch target 44px. Pill shape reserved for actions only.

**Layout**
- 8px base unit; 80px section padding (48px on small phones); content width ~980px text, ~1440px grids, full-bleed tiles; content locks at 1440.
- Tiles stack edge to edge, zero gap; the background colour change is the divider. Alternating rhythm (hero -> dark -> utility -> dark). For us, alternate near-black levels (#000 / #131209 / #181818) rather than white/dark.
- At least 64px air above headline, 40px minimum between content and the hero image. Breakpoints 1440, 1068, 833, 734, 640, 480; grids step 5 -> 4 -> 3 -> 2 -> 1.
- Full-bleed rectangular hero imagery, no rounding on tiles. Rounded 18px only for utility cards, 8px for inline imagery.

**Motion**
- The source documents almost none (only the 0.95 press scale). Do not infer Apple motion from it. Our motion comes from `docs/SPEC.md` (Embers Foundry) and `docs/DECISIONS.md`. Keep Apple's restraint: motion serves the product reveal, nothing decorative.

**Materials**
- Flat chrome: no shadows on cards, buttons, text; 1px hairline borders (rgba(0,0,0,0.08) on light; use a low-alpha white on dark).
- Exactly one soft shadow (`rgba(0,0,0,0.22) 3px 5px 30px`), only under product imagery resting on a surface.
- Sticky bars: ~80% opacity surface with backdrop blur (blur value not specified; choose ~20px and test).
- No decorative gradients; atmosphere comes from photography. Caution: our cinematic glow should be rendered into the art assets, not stacked as CSS gradients.

**Imagery**
- Photography/render first, UI recedes. Hero 21:9 or taller on desktop, 16:9 elsewhere; art-directed crops on mobile.
- Product renders as transparent PNG/WebP resting on a tinted surface; accessory/grid crops 1:1.
- Responsive `srcset` and breakpoint-matched crops; above-the-fold hero loads eagerly, others lazy.

**Do/Don't highlights to carry over**
- Do: one accent, tight display tracking, 17px body, alternating tile rhythm, pill for actions only, scale(0.95) press.
- Don't: second accent, shadows on chrome, decorative gradients, weight 500, rounded full-bleed tiles, body line-height under 1.47, mixed radius grammars.
- Do not copy Apple branding, wording, or product imagery.

## Next step
Create our own `DESIGN.md` (see anti-ugly loop, Gate 2) merging CompHub tokens with the rules above; reference `DESIGN.apple.md` by path.
