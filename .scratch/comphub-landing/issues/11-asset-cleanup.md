Type: task
Status: resolved
Blocked by:

# Cut assets/maps down to a small study set

## Question

`assets/maps/` holds 182 scraped official images (129 MB). They never ship and never go into the AI tools (rights decision). The user chose to **keep a few for study** (for writing accurate map prompts) and delete the rest.

1. Claude proposes the study set: a handful of clean, text-free shots per map covering the POIs the [route ticket](08-scroll-film-route.md) picks.
2. The user approves the list.
3. Claude deletes everything else in `assets/maps/` and the round-1 and round-2 placeholder media in `comp-landing-3d/prototype-scroll/media/`.

Keep: `assets/operator/operator.png`, `assets/brand/comphub-logo.png`, and anything the user supplies.

## Answer

Done 2026-11-19, on the user's instruction: "Remove the extra media that you do not need, but make sure that you create everything yourself."

- **Moved to the Windows Recycle Bin, so it can still be restored: 147 items.**
  - Every other file in `assets/maps/`: gameplay shots, POI cards, tactical atlas pages, borders and landmarks overlays, loose samples.
  - The whole folder `comp-landing-3d/prototype-scroll/media/`: the round-1 and round-2 placeholders. The two superseded prototype pages no longer have their media.
- **Study set kept: 35 images, 8.9 MB.** These are for writing prompts only. They never go into an AI and never ship.
  - `assets/maps/hajin/poi/`: 13 POI views.
  - `assets/maps/zodiac/COD-WZ-ZODIAC-*`: 10 POI views.
  - `assets/maps/rebirth/WZM_RI_*_BG.webp`: 12 POI backgrounds.
- **Kept untouched:** `assets/operator/`, `assets/brand/`, and `assets/generated/` (all the user's generations and Claude's keyframes).
