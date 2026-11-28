# Assets (public/media)

Built by `tools/art/*` from the shipped CompHub art. Scripts run from the project root with a Python that has Pillow, numpy, scikit-image and rembg.

| Path | KB | Purpose |
|---|---|---|
| camera/camera.mp4 | 4475 | All-intra 1280x720 30 fps scrub clip (doors to rooftop), `data-camera-src` |
| camera/camera-mobile.mp4 | 1554 | 720 wide variant |
| camera/poster.webp | 49 | First frame |
| hero/poster.webp | 52 | Hero plate (closed doors); LCP image, under the 120 KB budget so no poster-lcp |
| hero/hold.webp | 92 | Section plate (rooftop, last frame) |
| hero/operator-cutout.webp | 117 | Alpha Operator, 700 px wide (rembg isnet-general-use) |
| hero/operator-cutout-mobile.webp | 60 | 420 px wide |
| hero/fog.png | 17 | Both banks in one 672x376 image (the mounds mechanism clips it to each half) |
| hero/fog-left.png, fog-right.png | 9, 10 | Separate 336x376 banks |
| cards/tournaments, watch, maps, teams .webp | 77, 9, 53, 43 | 720x820 card crops, no baked gradient |
| maps/{hajin,rebirth,zodiac}-{1,2,3}.webp | 88-134 | Map heroes, see maps/index.json for POI names |
| og/og-1200x630.jpg | 96 | Social image (v2): cool doors plate, Operator cut-out right, CH lockup bottom-left, no baked claim text. `tools/art/v2_assets.py` |
| tournaments/featured-1920.webp | 33 | Featured-event backdrop 1920x800: abstract dark stage floor, one cyan edge line, no people, no text. New, not yet referenced. No empty-state image (use plain text) |
| maps/tiles/{hajin,rebirth,zodiac}-{1,2,3}-4x3.webp | 80-145 | Uniform 800x600 (4:3) centre crops of the 1080p sources, no vignette. New, not yet referenced; originals in maps/ stay for the large frame |
| desk/desk.webp | 42 | Desk with curved monitor; screen rect in `src/content/desk-monitor.ts` |

Hero above-the-fold weight: poster 52 + cut-out 117 + fog 17 + Archivo and Geist fonts 119 = about 305 KB (budget 450).

Notes: the Operator is about 340 px wide in the 1920 source still, so the cut-out is a 2x upscale. Rebirth map images are square top-down maps (1080 px, not upscaled).

v2 audit: ComfyUI was not running, so v2 assets are PIL-derived (no generation). Operator cut-out checked on near-black and cyan, no fringing, left unchanged. cards/*.webp keep their old crops (only tournaments.webp is referenced); the warm sunset command-room still and cards/maps.webp are off-palette if reused.

## Section plates and overlays (public/media/plates, public/media/overlay)

Generated locally with ComfyUI + FLUX.2 Klein 4B (`tools/art/gen_plates.py`, 1920x1088, 4 steps, seed 4242, reference #1 = `hero/hold.webp`, the same prefix for every plate), then one shared pipeline (`tools/art/grade_plates.py`): Lanczos to 2400x1350, per-plate gain, shade, black lift to #05080b, teal-steel shadow tint, S-curve, vignette, fine luma grain and dither, WebP at the best quality within the byte budget. Every plate has a `-1200.webp` variant. Raw generations stay in `tools/art/raw/`; `tools/art/contact-sheet.png` is the consistency check (all seven read as one world). No people, text, logos or UI. No ComfyUI upscale pass (Lanczos only).

Shared prompt prefix: "Cinematic still from one night-harbour sci-fi film, 35mm anamorphic lens, light film grain, low haze. Cold teal-steel shadows, near-black blacks, a single cyan accent light, warm amber only as a small glow at the horizon. Empty scene, no people, no characters, no text, no logos, no UI. Same world and palette as the reference image." followed by the scene line below.

| File | 2400 / 1200 KB | Scene line (generated) |
|---|---|---|
| plates/what-*.webp | 176 / 76 | Interior of a dark hangar bunker corridor with heavy riveted steel walls, a thin vertical cyan light seam in the distance, wet concrete floor reflecting the cyan, drifting fog, deep perspective, very dark. Grade gain 0.95. |
| plates/tournaments-*.webp | 61 / 19 | Wide night harbour seen from a high vantage, cranes and city lights far away, softly out of focus, calm dark water, moody teal haze, left-centre dark and quiet and empty. Gain 1.05, left shade 0.45, extra 1.6 px blur. |
| plates/desk-*.webp | 111 / 27 | Dark empty broadcast control room at night, large window with blurred harbour lights, soft blue monitor glow on a black desk, no people, no readable screens. Gain 0.78. |
| plates/maps-*.webp | 160 / 36 | Abstract cartographic topography, dark teal contour lines of terrain, faint grid, subtle glow, very dark, no labels. Gain 0.85. |
| plates/faq-*.webp | 41 / 8 | Very dark foggy empty rooftop at night, thick low fog, barely visible steel shapes, extremely low contrast. Gain 0.62, 1.2 px blur. |
| plates/cta-*.webp | 175 / 73 | Wide empty rooftop at dusk, wet concrete, low parapet, harbour and mountains beyond, warm amber horizon glow under dark teal clouds, left third dark and empty. Gain 1.0, left shade 0.55. |
| plates/footer-*.webp | 26 / 4 | Almost black empty harbour rooftop at night, dense fog fading to pure black. Gain 0.75, bottom fade 0.6. |
| overlay/grain.png | see disk | Procedural (`tools/art/overlays.py`): 512 px grey-alpha noise tile, 16 levels, about 4% opacity. Not generated by a model. |
| overlay/fog-strip.png | see disk | Procedural: 2400x600 transparent blurred-noise fog, horizontally seamless, soft vertical envelope. Not generated by a model. |

Rebuild: start ComfyUI, `python tools/art/gen_plates.py`, `python tools/art/grade_plates.py`, `python tools/art/overlays.py`, `python tools/art/contact.py public/media/plates tools/art/contact-sheet.png what-2400 ...` (use the ComfyUI embedded Python, which has Pillow and numpy). The what and cta 2400 plates sit at WebP q52-68 because the 180 KB cap binds; the rest are q82-84.

### Derived plates (QA round)
- `plates/faq-lit-{1200,2400}.webp`: brightened grade of `plates/faq-2400.webp` (sharp, local edit, no generation).
- `plates/partners-{1200,2400}.webp`: darker, mirrored crop of the window area of `plates/desk-2400.webp` (sharp, local edit, no generation).

## v3 "bright broadcast in glass" (public/media/v3, brand vectors)

Generated 2026-11-26 with local ComfyUI 0.46 + FLUX.2 Klein 4B (distilled, 4 steps, euler, cfg 1), driven by `tools/art/gen_plates.py --v3` (via `comp landing/tools/comfy/klein_image.py`). Plates are text-to-image (no night reference) at 2048x1152 with one shared prefix: "Cinematic photograph from one bright, colourful harbour-city film, shot on 35mm, crisp natural detail, fine film grain. The same coastal city in every shot: teal-green sea water, orange and white container cranes, sunlit concrete and pastel painted buildings, green hills behind. Physical surfaces: weathered concrete, painted steel, frosted glass. Empty scene, no people, no text, no letters, no logos, no signage." Raw generations (including rejected seeds) stay in `tools/art/raw/v3/`.

v3 grade (`tools/art/grade_plates.py --v3`, the same for every plate): Lanczos 2048 to 2400x1350, per-plate saturation and gain, gentle S-curve, deep shadows pulled 35% toward teal ink #0B2A33, top highlights rolled 50% toward bone #ECEAE4, 12% edge vignette, luma grain (sigma 0.0045) and dither, WebP at the best quality within 240 KB (2400) / 90 KB (1200). No model upscaler. `tools/art/contact-sheet-v3.png` is the consistency check: one bright world, no plate repeats another.

| File | 2400 / 1200 KB | Seed | Prompt summary (after the prefix) | Grade |
|---|---|---|---|---|
| v3/hero-plate-*.webp | 234 / 90 | 3101 | Golden hour, sun low right, view from a concrete rooftop parapet over the harbour, cranes and ships, upper half open cobalt-to-apricot sky for the wordmark | sat 1.08, q58 |
| v3/plates/what-*.webp | 224 / 81 | 3102 | Late-morning daylight, sunlit concrete promenade beside a container port, colourful containers, cranes, teal water | sat 1.08, gain 0.98 |
| v3/plates/tournaments-*.webp | 232 / 89 | 3113 | Daytime cool teal light, empty open-air rooftop broadcast stage: steel truss rig, concrete stage, frosted glass panels, empty tiered seating, harbour behind | sat 1.02, gain 0.96, cool shift 0.05 |
| v3/plates/maps-*.webp | 236 / 87 | 3104 | Clear midday, aerial drone view over the coastal city: coastline, turquoise shallows, container port, terracotta roofs, hills | sat 1.06, 0.5 px soften, grain 0.002 |
| v3/plates/faq-*.webp | 181 / 31 | 3105 | Calm afternoon, minimal bone plaster interior, tall frosted glass partition, blurred harbour through a window | sat 0.92 |
| v3/plates/cta-*.webp | 235 / 88 | 3106 | Dramatic sunset, sun on the horizon, orange-pink-gold clouds over teal sky, golden path on the water, crane silhouettes, concrete pier | sat 1.08 |
| v3/plates/footer-*.webp | 239 / 88 | 3107 | Late afternoon, weathered board-formed concrete wall with pits and dappled water reflections, harbour on the left | sat 1.0, gain 0.92 |
| v3/desk-*.webp | 239 / 87 | 3118 | Late-afternoon room with a big window wall over the colourful harbour; centred dark desk, flat monitor straight-on with a plain light-grey screen, glass-panel gaming PC with teal/cyan RGB fans, keyboard, mouse, headset; empty desk ends left/right for the chibi | sat 1.06; then `tools/art/desk_screen.py`: screen quad fitted (least-squares edges), screen replaced by a 60 px blur of itself (flat, even light grey #D2D2D2-ish), bezel badge painted out with the bezel colour |
| v3/desk-screen.json | - | - | Screen quad in the 2400x1350 desk: tl 873.2,644.1 / tr 1450.0,643.7 / br 1459.4,952.9 / bl 866.9,960.6 (+ percentages). Debug overlay `tools/art/raw/v3/desk-screen-debug.png` | - |
| v3/operator-hero.webp (951x2400) | 241 | 3221 | Edit of `comp landing/assets/operator/operator.png` (ReferenceLatent): same Operator (black NVG helmet, cyan visor, balaclava, black/white suit, CH chest mark, cyan soles), full body front-facing, neutral light plus warm golden-hour rim from camera left, flat chroma-green background; 1152x2048 | `tools/art/key_v3.py`: colour-difference key (a = 1 - greenness / plate greenness, background plate by normalised convolution), main component, pinhole fill, edge unmix + despill + 3 px interior-colour decontamination, 1 px choke, 0.6 px feather, Lanczos to 2400 tall (1.2x). rembg has no model installed. Checked on bone and teal (`raw/v3/operator-on-{bone,teal}.png`): no green or flare fringe; soft light tread under the boot soles is from the source |
| v3/operator-hero-mobile.webp (475x1200) | 110 | 3221 | Same cut-out | Lanczos down |
| v3/chibi-800.webp (356x800) | 79 | 3311 | Edit of `comp landing/assets/generated/batch-01/03-chibi-sheet.png`: same chibi (big black helmet, goggles, CH hoodie, cyan soles), three-quarter front, goggle lenses empty dark smoked glass with no eyes or glow, chroma green; 1152x1536 | Same key as the Operator |
| v3/chibi-visor.json | - | - | Lens areas in chibi-800 pixels: left cx66 cy213 rx21 ry22, right cx172 cy213 rx44 ry26 (one wide goggle, split at the nose bridge). Debug `raw/v3/chibi-visor-debug.png` | - |
| v3/texture/concrete.webp | 28 | 1 | Procedural (`tools/art/textures_v3.py`), 1024 tileable: periodic 1/f mottle, float marks, sand tooth, wrapped air-hole and aggregate stamps, tinted teal ink | not a model |
| v3/texture/paper.webp | 36 | 2 | Procedural, 1024 tileable: soft cloud, tooth, 2600 short wrapped fibres on bone | not a model |
| v3/texture/glass-grain.png | 128 | 3 | Procedural, 1024 transparent: 10% sparse black/white specks at 10-17% alpha (about 1.3% mean) | not a model |
| v3/texture/topo.svg | 32 | 73 | Our own contour pattern: periodic sum-of-sinusoids height field, marching squares, 22 levels, 512-unit seamless tile, stroke currentColor. Not derived from the TLS logo | not a model |
| brand/tls.svg, tls-mark.svg, tls-2048.png | 148, 13, 456 | - | Faithful redraw of `brand/tls.webp` (`tools/art/tls_vector.py`): least-squares circle (r 99.26, stroke 1.33), PCA-fitted flight path in two segments hidden behind the type, letters/plane traced from the luma coverage (8x cubic, iso 0.5) with straight parts made exact and curved parts kept, stars refitted as regular upright five-point stars of equal area, topo background as smoothed centre-lines in `<g id="topo">`. Colours measured from the file: lime #BEFE04, black #000100, topo #191D0E. Stroke weights calibrated by luma against the source. 256 px render vs original: mean abs error 3.6/255 (`raw/tls-render256.png`, `raw/tls-diff.png`). tls-mark.svg = lime only, transparent, no topo | sharp/librsvg render |
| brand/mark.svg (public/brand) | 1 | - | CH mark traced from `media/brand/mark.png` alpha (`tools/art/mark_vector.py`), 6 polygons, straight edges, fill currentColor, even-odd (facet gaps and the C/H seam stay open). IoU 0.994 vs the source alpha (`raw/mark-diff.png`) | - |

Rebuild v3: start ComfyUI, `python tools/art/gen_plates.py --v3 hero what tournaments:3113 maps faq cta footer desk:3118 operator:3221 chibi:3311` (the grade reads `desk-s3118`, `tournaments-s3113`; key reads `operator-s3221`, `chibi-s3311`), then `python tools/art/grade_plates.py --v3`, `python tools/art/desk_screen.py`, `python tools/art/key_v3.py`, `python tools/art/textures_v3.py`, `python tools/art/tls_vector.py`, `python tools/art/mark_vector.py`, `python tools/art/contact.py public/media/v3 tools/art/contact-sheet-v3.png hero-plate-2400 plates/what-2400 plates/tournaments-2400 desk-2400 plates/maps-2400 plates/faq-2400 plates/cta-2400 plates/footer-2400`. Use the ComfyUI embedded Python (Pillow, numpy, scipy, scikit-image); the vector scripts call `node` + the project's `sharp` to rasterise SVG.

### Desk chibi v2 (pointing)

| File | KB | Seed | Prompt (short) | Post |
|---|---|---|---|---|
| v3/chibi-point-800.webp (443x800) | 66 | 3401 | `tools/art/gen_plates.py --v3 chibi-point:3401`: the same chibi (reference `raw/v3/chibi-s3311.png`), turned right towards the monitor, arm out pointing right with the index finger, goggle lenses empty dark glass; chroma green, 1152x1536. Seeds 3402 and 3403 kept in raw/ as alternates. | `tools/art/key_v3.py chibi-point` (same key as the Operator). Lenses measured on the 800 px cut: left cx152 cy214 rx38 ry24, right cx252 cy214 rx40 ry24 (src/content/desk-monitor.ts). |

### Photographic grounds (realistic backgrounds)

| File | KB | Seed | Prompt (short) | Post |
|---|---|---|---|---|
| v3/texture/concrete-real.webp (1536 tileable) | 168 | 4101 | FLUX.2 Klein material photo, 2048: dark teal painted lime plaster wall, soft trowel marks and pores, flat even light, straight-on (`tools/art/raw/v3/tex/ink-s4101.png`) | `tools/art/textures_real.py`: luminance high-pass (sigma 110), local RMS normalise + tanh soft-clip at 2.6 sigma, half-tile cosine blend (variance-preserving) for a seamless wrap, Lanczos to 1536, colour = ink ground token x (1 + amp x detail), WebP under 240 KB. Used by `src/lib/brand-art.ts` for the ink sections |
| v3/texture/paper-real.webp (1536 tileable) | 132 | 4201 | FLUX.2 Klein material photo, 2048: off-white cotton rag paper, fine fibres and tooth, flat light (`tools/art/raw/v3/tex/bone-s4201.png`) | Same script, graded to the bone ground. The procedural `concrete.webp` / `paper.webp` stay as the fallback |

### Maps (real images)

`public/media/maps/{hajin,zodiac,rebirth}/<slug>-<width>.webp`, written by `tools/art/maps_build.py` from the user's own files in `comp landing/assets/maps` (read-only); `public/media/maps/index.json` lists the source file, sizes and KB of each. Hajin and Zodiac are ground-level screenshots (16:9, 640/1280 plus a 1920 hero); Rebirth Island exists locally only as top-down tactical map crops (1:1, 640/1080), shown and labelled as map views.
