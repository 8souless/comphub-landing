# CompHub: premium craft research (2026-11-26)

Method: WebSearch (standard) on Apple scroll sequences, autoplay policy, Awwwards game sites, ComfyUI Flux.2 Klein consistency. Sources are marked [S#]; items marked (practice) are established industry practice or my judgment, not a cited quote. Apple publishes no write-up of its own techniques, so (1) is reverse-engineered by third parties.

## Diagnosis in one line
The page is "dark flat UI + cutout on a void". Premium sites are the opposite: every section is a lit, photographic or rendered scene with depth, and the UI is a thin, quiet layer on top. The fix is mostly assets and compositing, then motion.

## 1. How Apple-style pages are built
- Scroll-scrubbed image sequence: pre-exported frames drawn to a `<canvas>`; scroll progress maps to a frame index (progress * frameCount, floored). Canvas is pinned (sticky/fixed) inside a tall section (e.g. 500vh) to create scroll distance. Typical 80-160 frames for a polished turn; keep frame dimensions identical; preload all frames; provide a static fallback for small/slow devices. [S1 CSS-Tricks, S2 GSAP forum AirPods thread, S3 setproduct, S4 ddingpy Apple-style write-up]
- GSAP ScrollTrigger is the common driver (pin + scrub); fits our Astro + GSAP + Lenis stack. Lenis smooths scroll; feed `lenis.on('scroll', ScrollTrigger.update)` and use `gsap.ticker` for Lenis raf (practice).
- Apple look (practice): huge hero imagery that is a single lit object on near-black, type that scales/fades with scroll (headline scales 1 -> ~0.8 and fades as image takes over), sticky pinned scenes that swap copy while the visual changes, 2-3 parallax layers at different speeds, one accent colour, very few UI elements. One idea per viewport.
- Type/spacing/buttons (practice): one sans family (SF-like; use Inter/Geist/"Neue Montreal"-class), 2-3 weights only; headline 56-96px desktop, tight tracking (-0.02 to -0.04em), line-height 1.05; body 17-21px, 1.4-1.5; max body width ~60ch; section padding 120-200px vertical; pill buttons (full radius), one primary filled + one text link with chevron, no outlines/glows stacks; hit area >= 44px.
- Video-scrub alternative: re-encode video with a keyframe every frame (`-g 1`) and set `currentTime` from scroll; heavier on decode than canvas frames, so prefer WebP/AVIF frame sequences or short ranges only (practice).

## 2. How Awwwards/3D/game launch sites feel premium
- Real scene per section: full-bleed environment plates, not panels. Depth stack: far plate (graded, blurred) > mid fog/smoke layers > subject > near foreground (dust, blurred debris, light streaks) > grain + vignette overlay. Awwwards case studies describe layered movement at different speeds (four layers for clouds, [S5]) and a final pass of noise, chromatic aberration and vignette plus fog-based reveal of content [S6 Unseen Studio]. Grain on section backgrounds adds "cinematic grit" [S7 AFTERMATH]. Game-world sites (Toom Archives by Immersive Garden) use matte-painting environments, weather and particles [S8].
- One art direction: same camera height/lens feel, same key-light direction, same palette, same grain, same grade across every image. Inconsistency is the main "AI slop" signal, more than model quality.
- Grade (practice): pick 2 hues max (e.g. cold steel-teal shadows + one hot accent from muzzle/fire/UI), lift blacks slightly (never pure #000 everywhere), add film grain 3-6% opacity, vignette 30-45%, subtle bloom on highlights. Duotone only for secondary/blurred plates.
- Cutout integration (practice): match colour temperature and black level of plate; add contact/ground shadow, rim light from the plate's key direction, atmospheric haze in front (fog layer over lower legs), slight depth blur on far plates, edge feather 1px + light wrap. Never drop a sharp cutout on a flat gradient.
- Avoid empty dark UI (practice): content sits on imagery or on translucent glass over imagery; use big type crossing over images (mix-blend, clipping), asymmetric layouts, scale contrast (one huge element per section), thin 1px hairlines at 8-12% white instead of filled grey cards, real numbers/data as graphics.

## 3. Autoplay video intro (doors open, reveal Operator)
- Muted autoplay is allowed in Chrome; unmuted is blocked without engagement [S9 Chrome autoplay]. Requirements: `muted autoplay playsinline` attributes (iOS fullscreens without playsinline) [S10].
- iOS Low Power Mode can block autoplay, and detection is unreliable; if `play()` rejects or a paused event fires early, show poster + "tap to play"/skip, and treat intro as complete [S10, S11 Apple forum]. Test on a real iPhone with Low Power Mode.
- Sound: do not rely on audio. Optional sound-on toggle only after first user gesture.
- Preload strategy (practice): inline critical poster (the final reveal frame, ~60-120KB AVIF/WebP) so LCP is the poster, not the video; `preload="auto"` on the video; start the page content only after `canplaythrough` or a 2.5s timeout, whichever first; never block interaction. Skip button visible from t=0 (also keyboard focusable). Session-gate: play once per session (sessionStorage), replay on request.
- `prefers-reduced-motion`: skip video, show the poster/final frame statically; no scrubbing sequences, no parallax.
- Mobile: serve a 9:16 or 4:5 crop at 720p, separate source via `<source media>`; consider canvas frame sequence of ~48 frames at 720w if video decode is flaky.
- Budgets (practice): desktop MP4 (H.264) 1080p, 4-6s, <= 2.5MB (CRF ~26, 24fps, no audio, `-movflags +faststart`); add WebM/AV1 or H.265 variants if size matters; mobile <= 1.2MB; poster <= 120KB. Total intro cost <= 3MB on desktop. Frame sequence scenes: WebP/AVIF at 1600w, ~50-80KB each, <= 120 frames, lazy-load by section.
- Fallback chain: video -> poster static -> final composed hero (no intro).
- Implementation shape: hero `<video>` is the doors-opening shot ending exactly on the composed hero plate; DOM hero (Operator PNG layer + giant word + UI) crossfades in over the last frame at identical position, so there is no pop. Render the video from the same composite as the static hero.

## 4. AI-slop tells (dark/gaming) and fixes
| Tell | Fix |
|---|---|
| Flat dark rectangular panels, uniform grey cards, rounded corners everywhere | Sections are full-bleed scenes; cards become glass (backdrop-blur over imagery) or hairline-only; vary shapes |
| Neon cyan/purple gradient + glow on everything | One accent colour, glow used once per viewport, from a real light source |
| Cutout floating on gradient, no shadow/haze | Plate behind, contact shadow, rim light, fog in front, colour match |
| Stock-looking inconsistent images (different lighting/lens/palette) | Style lock, one seed family, shared grade LUT/overlay applied to all |
| Pure black voids, banding in gradients | Lift blacks to #07090c-ish, add 3-6% grain to kill banding, dither |
| Huge text with outer glow/stroke effects | Clean solid type, subtle depth via layering behind subject; text reacts to scroll |
| Generic icons/emoji, 3-up feature grids, centered everything | Editorial layouts, asymmetry, real product screenshots/data |
| Particles = random dots everywhere | Few, depth-blurred, directional (embers/dust in the light beam), low opacity |
| Same fade-up on every element | Distinct choreography: pin, scale, mask reveal, parallax; max 2-3 motion types |
| Lorem-tier copy, vague superlatives | Specific claims, numbers, short imperative CTAs |
| Over-sharpened AI textures, melted details, fake text in images | Upscale carefully (low denoise), no text in generated images, inpaint hands/gear, discard bad frames |

## 5. Asset requirements and ComfyUI guidance
Common art direction (write once, apply everywhere): night urban warzone, cold desaturated teal-steel shadows, single warm orange accent from fire/muzzle/flares, key light from upper-left behind-rim (back/side), low haze, anamorphic-ish 35mm look, eye-level or slightly low camera, shallow depth on far plates, film grain.

Per section (generate plates WITHOUT characters, then composite; 16:9 plates at 2560x1440 working, export 2400w WebP/AVIF; parallax layers as separate PNG/WebP with alpha):
1. Intro doors: blast-door shot, 3 states or a rendered/Wan video; end frame = hero plate. 1920x1080 video + 3840x2160 still master. Light: warm slit light between doors, cold ambient.
2. Hero plate: hangar/bunker interior behind doors, 16:9, key from front-left, deep fog floor. Plus Operator cutout 3000px tall PNG with rim light right-back, plus fog layer (transparent, 2400x800) and foreground dust layer.
3. Features/Modes: one plate each (or one wide 21:9 plate panned across sections), same horizon height and palette; different time-of-light only via grade.
4. Leaderboard/stats: dark blurred cityscape plate (heavy blur, low contrast) so data pops; pure image, no UI baked.
5. Community/CTA: wide bright-accent plate (flare/fire on horizon) for emotional peak; Operator silhouette small.
6. Footer: darkest plate, fog fade-to-bg.
7. Shared overlays: grain tile (512 PNG), vignette, light-leak (orange, screen blend), smoke loop (WebM alpha is poorly supported; use a PNG fog strip + CSS drift), particles (canvas, <=60 particles).

ComfyUI consistency (Flux.2 Klein): Klein unifies text-to-image and editing and supports multi-reference and style transfer [S12 Comfy docs/blog]; community 1/2/3-reference workflows exist, and a Ref Latent Controller node tunes reference strength [S13]. Recommended:
- Make one "hero master" plate you love; use it as reference image #1 for every other plate (img2img/edit workflow, 2-3 refs: master plate + the Operator + a mood board frame). Keep the same style prefix paragraph in every prompt (lighting, palette, lens, grain).
- Fixed seed for look-development, then vary only the scene noun; keep resolution/sampler constant. Train or find a small style LoRA from 15-30 curated frames if drift persists (practice; I found no ready "style lock" LoRA [S12]).
- Negative/clean rules: "no text, no logos, no UI, no people" for plates; generate Operator separately with matching light direction, then composite.
- Upscale with a low-denoise (0.2-0.3) tile pass; apply one shared colour grade and grain in post (ffmpeg LUT or a ComfyUI/Photoshop-style node) so all plates share black level.
- Video (Wan): use hero master still as first/last frame (I2V / FLF2V) for door opening; short (4-5s), then interpolate/upscale; check loops/end frame equals static hero.
- Composite recipe in page: plate (parallax -4%) > fog (-8%, drift) > Operator (0%) > foreground dust (+10%, blurred) > grain/vignette overlay (`mix-blend-mode`), plus ground shadow ellipse under the Operator.

## 6. Prioritized "what to do to our page" (Astro + GSAP + Lenis)
1. Fix art direction doc: palette, key-light direction, lens, grain; one shared prompt prefix (30 min, unblocks all assets).
2. Generate the hero master plate (hangar/bunker) and lock it as the reference for all other plates.
3. Re-render Operator cutout to match that light (rim light, colour temp), add ground shadow and fog-in-front layers.
4. Produce the door-opening intro video (Wan I2V/FLF2V) ending on the hero plate; encode desktop <=2.5MB, mobile <=1.2MB, poster <=120KB.
5. Build intro component: muted autoplay playsinline, skip button, once-per-session, `play()`-reject fallback to poster, reduced-motion bypass, 2.5s timeout, seamless crossfade to DOM hero.
6. Replace every flat panel with a full-bleed plate per section (min 5 plates) at the same horizon/palette; remove grey card fills.
7. Add shared overlay layer: grain, vignette, orange light-leak (screen), applied site-wide at low opacity.
8. Parallax stack in hero (plate/fog/Operator/dust) with GSAP ScrollTrigger scrub; Lenis wired to ScrollTrigger.
9. One pinned Apple-style scene (e.g. Operator/loadout) using a canvas frame sequence (60-90 frames, WebP, lazy preload, static fallback on mobile/reduced-motion).
10. Hero type: scale-and-fade giant word on scroll, solid fill, tight tracking; drop glow/outline effects.
11. Convert cards to glass over imagery or hairline-only (1px, 8-12% white); one accent colour, one primary pill CTA per viewport.
12. Typography/spacing pass: single family, 2-3 weights, 120-200px section padding, 60ch measure, 44px hit areas.
13. Reduce motion vocabulary to 3 distinct choreographies (pin, mask reveal, parallax); remove repeated fade-ups.
14. Performance: AVIF/WebP with srcset, hero poster as LCP, lazy sections, canvas frames only after hero; check Lighthouse and test iPhone Low Power Mode.
15. QA: side-by-side screenshot review of all plates for lighting consistency; discard/regenerate outliers; check reduced-motion and mobile crops.

## Sources
- S1 https://css-tricks.com/?p=308477
- S2 https://gsap.com/community/forums/topic/25188-airpods-image-sequence-animation-using-scrolltrigger/
- S3 https://setproduct.com/blog/how-to-3d-animate-scroll
- S4 https://ddingpy.github.io/mynote/posts/building-an-apple-style-scroll-experience-like-the-macbook-neo-page
- S5 https://www.awwwards.com/making-the-annual-awards-voting-website-2021.html
- S6 https://www.awwwards.com/unseen-studio-by-unseen-studio-wins-sotm-february-2023.html
- S7 https://contra.com/p/YoqM2c2N-aftermath-a-dark-fantasy-game
- S8 https://awwwards.com/aten7-by-immersive-garden-wins-sotm-july-2023.html and https://immersive-g.com/projects/aten7
- S9 https://developer.chrome.com/blog/autoplay
- S10 https://www.testmuai.com/blog/video-audio-autoplay-policies-across-browsers/
- S11 https://developer.apple.com/forums/thread/709821
- S12 https://docs.comfy.org/tutorials/flux/flux-2-klein.md and https://blog.comfy.org/p/flux2-state-of-the-art-visual-intelligence
- S13 https://gitee.com/qianger88/ComfyUI-Flux2Klein-Enhancer and https://huggingface.co/wizdroid/comfyui-workflows

Caveat: search snippets only (pages not opened); numbers marked (practice) are recommended budgets, not measured from our assets.
