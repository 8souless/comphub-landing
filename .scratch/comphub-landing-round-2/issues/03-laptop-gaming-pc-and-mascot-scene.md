Status: resolved
Type: prototype (HITL)
Blocked by: 01, 02

## Question

Design the laptop scene: a gaming PC set up next to the laptop, with the chibi mascot beside it, and the operator's face matched to the reference from ticket 01. Make a still for the laptop scene (klein_image) to react to before any clip is re-rendered. Confirm which segments (S14–S17 at minimum) change.

## Answer

User (2026-11-20), after reviewing `assets/generated/batch-03/contact-sheet.png`:
- **No laptop.** The desk is a gaming desktop PC with a **curved gaming monitor**, and nothing else. The chibi mascot stands beside the PC.
- The live Twitch player that used to sit on the laptop screen moves to the curved monitor. The final desk shot frames the monitor front-on so the player's rectangle lines up (`screen` in `site/src/scripts/config.ts` is updated after the recut).
- Opening cameo: **B2**, the chibi small on the rooftop parapet.
- Door clip: re-render without the translucent fade-in.
- Stage 2 approved in full: fix 05's back to the real CH mark, door clip v3 ending on the cameo frame, frame-audit re-renders S06, S09, S10, S11, night desk block S13–S17, then recut.
