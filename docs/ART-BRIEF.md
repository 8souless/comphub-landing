# Art brief: CompHub replacement for the forge art

Each asset below replaces one row of SPEC section 1, with the same role, size, framing and alpha rules. Generate with an image tool for stills (Higgsfield or similar) and an image-to-video tool for the clip (Kling 3.0 in the spec). Drop the files in `public/assets/` using the names below; the code reads them from a manifest, so no URLs are needed.

## Shared look (from the CompHub design tokens)
- Black base `#000000`, surfaces `#181818`–`#313131`, warm black `#131209`.
- Accents: cyan `#19d3ff` (main light source), amber `#ffb547` (secondary), live red `#ff3b5c` (tiny details only). No purple.
- Setting: CompHub's "command room" (the broadcast and tournament control room), Warzone mood. The Operator (CompHub's soldier) may appear small or as silhouette; keep faces off.
- Replace the forge scene with: a dark concrete bunker/command hall, a heavy blast door in place of the iron gate, a glowing cyan ring/display in place of the molten copper disc, floodlight rigs in place of braziers, a cyan skylight slit at the top, wet reflective floor.

## Assets
| File | Replaces | Size | Prompt (start here) |
|---|---|---|---|
| `hero-plate.webp` | Hero plate | 1344×752 | Straight-on view of a dark concrete command bunker courtyard, a black steel blast door with a glowing cyan ring behind its bars, two floodlight rigs, a cyan skylight slit at the top, wet reflective floor, cinematic, no text, no UI, no figures in the middle |
| `section2-plate.webp` | Section 2 plate | 1344×752 | Same location from a three-quarter angle, blast door in the right two-thirds, skylight running diagonally, dark rubble in the bottom-left foreground |
| `mounds.png` | Rock mounds | 1344×752, **transparent PNG** | Two charcoal concrete-and-sandbag barricade mounds with a cyan rim light, left one highest at the left edge, right one highest at the right edge, slopes meeting in a V exactly at bottom centre, alpha background |
| `cards.webp` | Card sheet | 1024×1024, 2×2 grid | TL: tournament hall with a light shaft. TR: broadcast desk with monitors. BL: Operator silhouette at a map table with a glowing cyan map. BR: the blast door with floodlights. Same style across all four |
| `camera.mp4` | Camera video | 1280×716, 24 fps, 5 s, H.264, no audio | Image-to-video: first frame `hero-plate`, last frame `section2-plate`, one continuous camera arc to the right |

## Rules
- The video's first and last frames must match the two plates, or the scrub will visibly jump. Generate the plates first, then feed them to the video tool as start and end frames.
- The mounds image needs a clean alpha. The spec's green-edge clean-up (SPEC 5) stays in the code as a safety net.
- Keep the empty areas the spec's text sits on dark: top band for title and nav, bottom for the big word and captions.

## Open questions this brief creates
1. **The big word.** Decided: "COMPHUB", 7 letters. The spec's six staggered timings get a seventh (see DECISIONS.md).
2. **Fonts.** The spec uses Archivo Wide and Onest; CompHub uses Geist and Geist Mono. The big word's width and the 1.05 scaleX depend on the typeface.
