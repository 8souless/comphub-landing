# CompHub — Batch 01 assets

This package contains the six requested landing-page stills plus the canonical operator reference and brand marks.

## Files

- `assets/generated/batch-01/01-style-key.png` — rooftop/coastal-city style key.
- `assets/generated/batch-01/02-operator-sheet.png` — canonical five-angle operator turnaround supplied by the user.
- `assets/generated/batch-01/03-chibi-sheet.png` — chibi mascot design sheet.
- `assets/generated/batch-01/04-doors-closed.png` — closed industrial blast doors.
- `assets/generated/batch-01/05-doors-open-reveal.png` — open-door hero reveal, extracted from the previously generated reveal composition.
- `assets/generated/batch-01/06-command-room.png` — operator facing camera in the three-pane command room.
- `assets/operator/operator.png` — canonical operator reference; use this as the character reference for all future renders.
- `assets/branding/CH-mark-transparent.png` and `CompHub-horizontal-lockup.png` — real brand artwork for overlays.

## Character lock — do not redesign

Treat `assets/operator/operator.png` as the source of truth. Preserve the exact helmet and NVG mount, cyan visor, balaclava, hooded jacket, pearl-white side panels, cyan piping, harness, pouches, gloves, shoulder patch, cargo trousers, and boots. Trousers remain moderately loose and drape over the boot tops. Preserve the same body proportions and silhouette. Change only pose, camera angle, and environment. Do not invent new armor, weapons, straps, colourways, or logos.

## Visual direction

- 16:9 PNGs at 1920×1080.
- Dark charcoal / black, pearl-white and electric-cyan identity.
- Cinematic blue-hour coastal port environment, warm amber horizon, atmospheric haze, wet reflective surfaces.
- No purple background, no unrelated text or watermarks.
- Use the supplied real logo assets for precise branding instead of relying on AI-generated lettering.

## Production notes

The supplied original operator sheet is preserved as the master reference. The stills were normalized to 1920×1080 for the requested delivery size. The open-door reveal is a crop from the previously generated reveal composition to provide a standalone frame. For final production, use the master reference image to maintain operator consistency across any additional renders and video interpolation.

## Suggested Claude workflow

1. Inspect all six stills and the master reference before implementing the landing page.
2. Use the master operator image as the single character reference for any new generations.
3. Build the door-opening motion from the closed-door and open-reveal stills; do not treat the 12-panel storyboard as a final frame.
4. Keep the operator's appearance locked across hero, command-room, and explainer sections.
5. Use the supplied CH mark and horizontal lockup for exact logos.
