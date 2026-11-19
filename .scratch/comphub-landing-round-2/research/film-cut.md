# Film cut, round 2 (clean parts only)

Output: `site/media/film.mp4`, 1469 frames = 48.97 s, 1280×720, 30 fps, libx264 crf 26, g 10, bf 0, faststart, no audio (21.8 MB).
Built by `cut.mjs` (session scratchpad; the logic is this table). Times are clip-local seconds (frame / 30). "Hard" = joined on the shared keyframe (the next clip's first frame is dropped). "Xfade" = 10-frame (0.33 s) crossfade.

| # | Piece | In → out (s) | Frames | Join into this piece | Film time (s) | Content | Why trimmed |
|---|---|---|---|---|---|---|---|
| 1 | S01 | 0.00 → 0.90 | 27 | start | 0.00 | Vault doors, light seam | Drops 1.0–5.0 s: glowing figure and hat-like silhouette |
| 2 | S02 | 2.00 → 5.03 | 91 | Xfade | 0.57 | Operator walks out onto rooftop | Drops 0–2.0 s: inherited K01 silhouette |
| 3 | S03 | full | 150 | Hard | 3.60 | Operator turns on rooftop | — |
| 4 | S04 | full | 150 | Hard | 8.60 | Into the office | — |
| 5 | S05 | full | 150 | Hard | 13.60 | Office, Operator exits | — |
| 6 | S06 | 2.60 → 5.03 | 73 | Xfade | 18.27 | Window → village aerial (Hajin) | Drops 0–2.6 s: unmasked man with tablet |
| 7 | S07 | full | 150 | Hard | 20.70 | Village → radar hill | — |
| 8 | S08 | full | 150 | Hard | 25.70 | Radar hill → island plant | (optional re-render in audit; on-model, kept) |
| 9 | S09 | 0.00 → 0.57 | 17 | Hard | 30.70 | Island plant | Drops 0.6–5.0 s: crane vehicle |
| 10 | S10 | 0.00 → 1.10 | 33 | Xfade | 30.93 | Prison yard | Drops 1.1–3.6 s: flying figure, small figure |
| 11 | S10 | 3.60 → 5.03 | 43 | Xfade | 31.70 | Offshore tank platform | — |
| 12 | S11 | 3.50 → 5.03 | 46 | Xfade | 32.80 | Factory valley (Zodiac) | Drops 0–3.5 s: unmasked pilot and its ghost |
| 13 | S12 | full | 150 | Hard | 34.33 | Valley → warehouse | — |
| 14 | S13 | full | 150 | Hard | 39.33 | Warehouse → Operator at desk | — |
| 15 | S14 | 0.00 → 1.37 | 41 | Hard | 44.33 | Operator at desk, wide | Drops 1.4–3.7 s: visor turns into glowing face shield, Apple-style logo |
| 16 | S14 | 3.73 → 5.03 | 39 | Xfade | 45.37 | Laptop close-up | — |
| 17 | S15 | 0.03 → 2.30 | 69 | Hard | 46.67 | Laptop, mascot steps in beside it; ends 48.97 | Drops 2.3–5.0 s: laptop turns transparent, cube. S16, S17 dropped (cubes) |

Final frame (end of S15 at 2.30 s): laptop left with a clear, evenly lit screen; chibi mascot beside it on the right. Laptop screen rect used for the Twitch player: `{ x: 150, y: 162, w: 500, h: 338 }` in the 1280×720 frame.

Checked with contact sheets of the output at 1.5 fps and the tail at 3 fps: only the Operator and (at the end) the mascot appear; no face, no vehicle, no flying figure, no logo, no cubes.

Poster: `site/media/poster.jpg` = film frame at 0.3 s (closed vault doors with the cyan seam; matches the CH split on load).
