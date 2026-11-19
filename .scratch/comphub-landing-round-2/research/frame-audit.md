# Frame audit: other subjects and official imagery

Method: 2 fps frames (t ≈ 0.0, 0.5 … 4.5 s) from each `assets/film/segments/Snn/clip.mp4` at 320 px, tiled into contact sheets, plus a sheet of keyframes `assets/generated/batch-02/K00–K17.png`. Segment Sn runs K(n-1) → K(n). Timestamps are approximate (±0.25 s).

Rule applied: only the Operator (masked, black/cyan, CH logo, cyan visor) and the chibi mascot may appear.

| Seg | Subjects | Verdict | Problems (time) | Cause |
|---|---|---|---|---|
| S01 | Vault door, Operator silhouette in doorway | Regenerate keyframe (minor) | 1.0–1.5 s figure is a washed-out glowing white/cyan body; 2.0–4.5 s silhouette reads as a man in a wide-brim hat/cap, not the helmet | K01 silhouette itself has the hat-like head shape; the glow at 1.0–1.5 s is motion |
| S02 | Operator walking out onto rooftop | OK | Silhouette at 0–1.5 s inherits K01 hat shape; on-model from 2.0 s | K01 (fixed with S01) |
| S03 | Operator turning on rooftop | OK | — | — |
| S04 | Operator walks into office | OK | — | — |
| S05 | Operator in office, walks to camera, exits | OK | 2.5–3.0 s very close back-of-head pass, still masked | — |
| S06 | Office → village aerial | **Re-render clip** | 0.5–2.0 s an unmasked man (visible face, helmet, cyan glasses, black T-shirt with small logo) walks in holding a tablet/black box | In-between motion only (K05 empty office, K06 village) |
| S07 | Village → radar-dome hill | OK | — | — |
| S08 | Radar hill → chemical-plant island | Re-render clip (optional) | 1.5–2.5 s Operator leaps/flies off the hill and runs across the water; on-model but physically odd | In-between motion |
| S09 | Island plant → prison yard | **Re-render clip** | 1.0–4.5 s stray vehicle with crane arm and dangling black blobs drives across water into the yard | In-between motion (K08 / K09 have no vehicle) |
| S10 | Prison yard → offshore tank platform | **Re-render clip** | 1.5–2.5 s a dark flying figure / drone-like creature with rotor blur swoops past the tower; 3.0 s small figure on platform | In-between motion |
| S11 | Platform → factory valley | **Re-render clip** | 0.5–3.0 s off-model pilot: exposed human face (nose, mouth, chin) under a different helmet, goggles, olive jacket; fades as a ghost over 2.5–3.0 s | In-between motion (K10, K11 clean) |
| S12 | Factory valley → warehouse | OK | — | — |
| S13 | Warehouse → Operator at desk | OK | 1.0–1.5 s transition through window, fine | — |
| S14 | Operator at desk → laptop close-up | Re-render clip | 2.5–3.5 s visor turns into a full glowing face shield with face-like features; 3.0 s laptop shows an Apple-style logo | In-between motion |
| S15 | Laptop → chibi mascot appears | Regenerate keyframe | 2.0–3.0 s laptop goes semi-transparent; floating glowing cyan cube by mascot's feet at 4.0–4.5 s | Cube is in K15 (keyframe); transparency is motion |
| S16 | Chibi mascot dancing | Regenerate keyframe | 2.0–4.5 s glowing cyan cubes multiply (one under foot, one floating beside) | K15 and K16 both contain the cube |
| S17 | Mascot desk → Operator + mascot in office | OK | 1.0–1.5 s fast cut through a different room, acceptable | — |

## Keyframe-level issues

- K01: Operator silhouette head reads as a hatted man. Regenerate.
- K15, K16: stray glowing cyan cube/block. Regenerate (removing the cube).
- All other keyframes (K00, K02–K14, K17) show only the Operator, the mascot or empty scenes.

## Official Call of Duty / Hajin imagery

**No.** No frame in S01–S17 and no keyframe K00–K17 contains a title card, logo, "Rebirth Island", "Chemical Plant", "Hajin" text, or recognisable official key art / loading-screen composition. The island chemical plant (S08–S09), prison yard (S09–S10) and offshore platform (S10–S11) are generic generated locations evoking the setting, with no text or official branding.
