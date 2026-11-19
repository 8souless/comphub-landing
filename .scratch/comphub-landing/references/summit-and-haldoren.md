# Summit + Haldoren reference briefs (user-supplied, 2026-11-19)

I will give you these two codes. The first one is Summit. And in Summit I like when you open the website there is this transition of the building and the city. But instead of the city, I want to have like war zone maps, one of them, because I think it's more or Intriguing, especially for big maps like Battle Royal, instead of Resurgents at the beginning only it's better because so you can see the map and someone in the building. And another thing that I really like about this is the navigation bar at the top, the transparent one that looks like a dynamic island: 

<pasted_content id="bb5d">
# Harborlux — "Claim Your Summit" rainy-harbour penthouse hero

Build a single full-screen hero for a fictional luxury real-estate brand called HARBORLUX. On load it plays a 7.3-second cinematic intro, then stays live with a moving rain sky. In order: a pair of black lacquer doors slides open from the centre seam onto a top-down drone shot of a skyscraper rooftop pool at night. The camera tilts up and pulls back to reveal a rainy neon harbour skyline. The shot then turns into four separate image layers that drift at different speeds (parallax), while a giant white word "Summit" rises in letter by letter. Finally a man in a long dark coat rises into frame from below, standing at a glass balcony railing with his back to us, and his head overlaps the bottom of the giant word. Everything below is exact. Rebuild it pixel for pixel.

## 1. Media (use these exact URLs, do not re-host)

All images go through the images.higgs.ai resizer. Change the `w=` value to suit the screen: 2000 is enough for a 1600-wide stage, and for 1x screens round the needed width up to the next hundred. Videos are linked directly.

| Asset | URL |
|---|---|
| Doors (one image; the left half is the left door, the right half the right door) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063048_97fd9a70-adbe-46bd-bfce-ec1004f6c7d8.png&w=2000&q=85 |
| Aerial rooftop still (top-down, first frame of the tilt) | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063055_ee1debcd-d200-484f-b94f-fad6dcffd4eb.png&w=2000&q=85 |
| Back layer: violet storm sky, clouds, misty mountain ridges, dark calm water, no buildings | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063251_24fbd7cc-00df-49ec-8fbf-d8a0349b1e98.png&w=2000&q=85 |
| Mid layer: the whole neon city skyline, harbour water with reflections and boats, near-shore towers; sky is transparent | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063252_b9f2fecf-9be0-485f-842f-3aa6bbc251f2.png&w=2000&q=85 |
| Front layer: the man from behind, the glass railing (metal top rail and posts, the glass itself fully transparent), the wet reflective stone floor, potted plants at both edges; everything else transparent | https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063151_7804d758-a2eb-4499-9b56-8f493edbb206.png&w=2000&q=85 |
| Tilt video: top-down rooftop pool to the wide skyline (5.04 s, 1276×720, 24 fps, H.264, no audio). Its last frame equals the back and mid layers stacked. | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063355_a600befc-45d6-4a32-9db6-9d6565a89609.mp4 |
| Rain video: the back layer with pouring rain, racing clouds and rolling mist, locked camera (5.04 s, 1276×720, 24 fps, no audio). Its first frame equals the back layer. | https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063703_04e54df7-2236-4dff-b95b-a9a34c1f78ec.mp4 |

All five images and both videos share one 16:9 framing (2688×1520 source). They line up exactly when drawn into the same 16:9 box.

## 2. Font

Inter, a single variable file (weights 100–900, latin): https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2. Load it with @font-face (font-display swap, preloaded) and use it for everything. Weights used: 300 for the kicker, 400 for nav links, 600 for the wordmark, the active pill and the button, 700 for the giant word.

## 3. Colours and page

| Token | Value | Use |
|---|---|---|
| Page and hero background | #0D0A22 | behind everything, seen only before the images load |
| Ink | #180F3C | text on light pills and buttons |
| Button | #F2B8C0 (hover #F7C9D0) | "Enquire" |
| Text | #FFFFFF | wordmark, links, headline |
| Nav glass | white at 14% opacity, 12 px backdrop blur, a 1 px inner ring of white at 12% | pill bar |
| Link text | white at 88% | inactive nav links |
| Top shade | linear gradient from rgba(13,8,40,.45) at the top to transparent, covering the top 45% of the back layer | keeps the white text readable on the sky |

The page is exactly one screen tall (100svh, minimum 520 px) with overflow hidden. The tab title is "Harborlux — Claim Your Summit". The meta description is "Harborlux: harbour-view penthouses above a city that never sleeps. Claim your summit."

## 4. The stage (how every scene layer is placed)

- The hero is a full-viewport box, positioned relative, with isolation set.
- Inside it is a "stage": a 16:9 box that always covers the hero, centred both ways. Its width is the larger of the viewport width and the viewport height × 16/9; its height is that width × 9/16. At 1440×900 the stage is 1600×900, overhanging 80 px on each side.
- The stage holds, from back to front:
  1. **Back layer**: the back image, the two rain videos on top of it, and the top shade.
  2. **Headline block**: see section 6.
  3. **Mid layer**: the city image.
  4. **Front layer**: a glass tint panel, then the front image above it.
- Each layer fills the stage, and its image or video is object-fit cover. Transform origins: back 50% 40%, mid 50% 45%, front 50% 100%.
- **Glass tint** (the cut-out glass is fully clear, so this gives it body). It's a panel in the front layer:
  - Position: left 5.2%, right 4.1%, top 57.9%, height 25.4%. That's exactly between the posts, from the top rail down to the floor.
  - Fill: a vertical gradient from rgba(190,200,255,.10) to rgba(150,160,230,.05) at 60%, then rgba(120,130,210,.08).
  - Backdrop filter: blur 1.2 px, saturate 1.05.
  - Top edge: a 1 px highlight line in white at 18%.
- Positions in the scene, as % of the stage height:
  - the top of the man's head: 35.9%
  - the top of the metal rail: 57.9%
  - the bottom of the glass: 83.3%
  - the main mass of the skyline: from about 45%
  - the tallest towers: from about 33%

## 5. Nav (pinned to the viewport, not the stage)

The unit u is the smaller of (viewport width ÷ 1440) and (viewport height ÷ 900). At 1440×900, u = 1 px.

- **Bar**: top 52u, height 48u, side padding 125u, font 15u. Three groups, spaced apart.
- **Left**: the wordmark "HARBORLUX", weight 600, 17u, letter-spacing 0.28em, white, linking to "/".
- **Centre**: the pill bar, absolutely centred on the viewport, full nav height.
  - Bar: 5u padding, 6u gap, fully rounded, styled as the nav glass from section 3.
  - Four links, each 38u tall with 0 22u padding and fully rounded: "Home" (active: white fill, ink text, weight 600), "The Firm", "Skyline Homes", "Talk To Us".
  - Inactive links are 88% white. Hover adds a white 14% fill (0.25 s transition).
- **Right**: a 30u gap between two items.
  - A globe outline icon (20u, 1.5 stroke: a circle, an equator line and a lens-shaped meridian), a 9u gap, then "Eng" at 90% white.
  - The "Enquire" button: 44u tall, padding 0 27u, fully rounded, #F2B8C0 with ink text, weight 600. Hover lifts it 1 px and lightens it to #F7C9D0.

## 6. Headline (inside the stage, between the back and mid layers)

- **Text**: the kicker "Claim Your" (weight 300, letter-spacing −0.01em) and the giant word "Summit" (weight 700, letter-spacing −0.045em, line-height 1, white). The giant word is one h1 with an aria-label of "Claim Your Summit", and each letter is wrapped in its own inline-block span so it can animate.
- **Placement**: the block spans the viewport width, horizontally centred on the viewport even when the stage overhangs.
- **Size**: measure the word at 100 px, then use the smallest of:
  - (a) 62.5% of the stage width,
  - (b) 92% of the viewport width,
  - (c) the gap between the bottom of the nav (plus 3.5% of the viewport height) and the baseline, divided by 0.88.

  Turn each width into a font-size using the measured width per em. The result is about 290–295 px at 1440×900.
- **Baseline**: on landscape and desktop screens it sits at 43% of the stage height. That's just below the man's head top, so his head overlaps the lower part of "mm" and the tallest towers just touch the letters' feet. On portrait screens (height more than 1.2 × width), where the man is much larger, it sits at 36.2%, so his head only touches the base of the word.
- **Kicker**: its font-size is 0.118 × the word's size. Its top sits at the baseline minus the cap height (0.727 em) minus 0.02 em, so it rests on the cap line between the tall S and the lowercase letters. It's shifted 0.1 em left of centre.
- **Layering**: because the mid layer is above the headline, the city overlaps the word's feet. Because the front layer is above that, the man's head overlaps the word.

## 7. Opening layers (above the stage)

- An "opening" box covering the hero (z-index 6) holds the aerial still and, on top of it, the tilt video. Both are object-fit cover, and the video starts transparent.
- A "doors" box covering the hero (z-index 7) holds two panels, each 50% wide and full height. Both use the door image at background-size 200% 100%. The left panel shows the image's left half (background-position 0 50%) and the right panel its right half (100% 50%). Together they show the whole closed door, with the seam exactly in the centre.

## 8. The intro timeline (7.4 s, measured from the reference reel)

One master clock. Every element is a Web Animation of the full 7.4 s duration with fill "both". Keyframe offsets are time ÷ 7400, and each keyframe carries the easing to the next one. The animations are created paused, and one requestAnimationFrame loop sets every animation's currentTime to the elapsed time. The intro starts only once the door image, the aerial, all three layer images and the tilt video (canplaythrough) are ready, plus a 120 ms pause. A failsafe starts it at 5 s regardless.

| Time (s) | Element | Motion |
|---|---|---|
| 0.02 → 1.13 | Left door | translateX 0 → −101%, cubic-bezier(.1,.2,.8,1) |
| 0.02 → 1.24 | Right door | translateX 0 → 101%, cubic-bezier(.4,.6,.9,1) |
| 1.19 → 1.47 | Tilt video | opacity 0 → 1, ease-in-out (blends with the identical aerial still underneath) |
| 1.25 → 2.85 | Tilt video playback | The whole 5.04 s clip plays inside this 1.6 s window, so playbackRate ≈ 3.13. Every frame, the rate is nudged toward the target time ((t − 1.25 s) ÷ 1.6 s × clip length), clamped to 0.85–1.2 × the base rate. At the end of the window the video is paused on its final frame. The clip eases in and out by itself (7% of its motion by 0.5 s of clip time, 96% by 3.5 s). |
| 2.45 → 2.95 | Opening box (aerial + video) | opacity 1 → 0, cubic-bezier(.45,0,.55,1). The video is already at rest on its final frame, which is the back and mid layers stacked, so there's no visible change except the start of the rain. |
| 2.45 → 2.75 | Nav | opacity 0 → 1, translateY −6 px → 0, ease-out |
| 2.45 → 3.10 | Kicker | opacity 0 → 1, translate 0 0.5em → 0, cubic-bezier(.2,.65,.3,1) |
| 2.45 + i × 0.054 → +0.70 | Letters S, u, m, m, i, t (i = 0–5) | opacity 0 → 1, translateY 0.14em → 0, cubic-bezier(.2,.65,.3,1). They reveal left to right, spread over 0.27 s. |
| 2.40 on | Rain video | starts playing (see section 9) |
| 2.90 → 3.70 | Top shade | opacity 0 → 1, ease-in-out, so the sky doesn't darken in one step at the handoff |
| 2.90 → 4.30 | Back layer | translateY 0 → −1.5%, cubic-bezier(.45,0,.35,1) |
| 2.90 → 4.30, hold to 4.60, → 6.90 | Mid layer | translateY 0 → −4% with cubic-bezier(.45,0,.3,1), hold, then −4% → 0 with cubic-bezier(.45,0,.55,1). The city rises over the word's feet, then sinks back to uncover them. |
| 3.00 → 4.80 | Headline block | translateY 6% → 0, cubic-bezier(.3,0,.4,1). The word drifts up after its reveal. |
| 3.35 → 6.00 → 7.30 | Front layer | translateY 66% (fully below the frame) → −2.5% with cubic-bezier(.2,.5,.2,1). Most of the rise is done by about 4.5 s. Then it settles −2.5% → 0 with cubic-bezier(.45,0,.55,1), a soft bob at the end. |
| 7.4 | Everything | at rest. The intro class is removed and the opening and door boxes are hidden. |

Start states, applied while an "intro" class is on the hero so nothing flashes before the clock starts: the nav at opacity 0, the letters and kicker at opacity 0, and the front layer at translateY 66%.

## 9. The rain loop (back layer)

There are two video elements with the same rain clip, stacked on the back image. Each is muted, plays inline, preloads, starts at opacity 0, and has a 0.7 s linear opacity transition. "On" means opacity 1. The loop uses only the first 3.6 s of the clip, because its colour drifts after that.

1. When rain starts, video A goes to time 0, turns on, and plays.
2. On timeupdate, when the active video passes 3.6 − 0.75 s, the other video goes to 0, plays and turns on, and the active one turns off. The 0.7 s crossfade hides the seam.
3. The faded-out video pauses 0.8 s later.
4. The two videos keep swapping like this indefinitely.

## 10. Small screens

- **Below 820 px wide**: u becomes 1 px and the nav reflows.
  - First row: the wordmark (14 px, letter-spacing 0.22em) on the left; on the right, Eng (13 px, 16 px globe) and the Enquire button (36 px tall, padding 0 16px, 13 px).
  - Second row, full width with 12 px between rows: the pill bar, 40 px tall with 4 px padding. Its links are 32 px tall, 12 px text, padding 0 10px, and stretch to fill the bar.
  - The nav sits 16 px from the top with 18 px side padding.
- **At 360 px and narrower**: links shrink to 11 px with 6 px padding.
- **Short landscape screens** (height up to 500 px):
  - The nav is one row, 12 px from the top, 34 px tall, with 24 px side padding.
  - Wordmark 13 px; 12 px text everywhere else.
  - Enquire button 32 px tall.
  - The pill bar is centred, 34 px tall with 28 px links.
- **The stage**: it always covers the screen, so on a portrait phone it's the full height and is cropped at the sides, keeping the man centred. The headline follows the sizing and portrait-baseline rules in section 6.
- **Checked sizes**: 1440×900, 1536×686, 390×844, 360×640, 844×390 and 768×1024. None scroll sideways.

## 11. Reduced motion

If the visitor prefers reduced motion, skip the intro and show the final frame at once: doors and opening hidden, everything at rest, no videos playing. The back layer's still image stands in for the rain.

## 12. Acceptance checklist

- The doors split from the exact centre and are gone by 1.24 s.
- The rooftop pool turns into the tilt with no pop.
- The skyline doesn't jump at the handoff to layers (2.45–2.95 s).
- "Summit" reveals left to right while rising, and the nav fades in at the same time.
- The city overlaps the word's feet during 3–4.6 s, then sinks back.
- The man is fully hidden until about 3.4 s, rises, overshoots 2.5% and settles by 7.3 s.
- His head overlaps "mm" on desktop and touches the word's base on phones.
- The rain loop never visibly restarts.
- The nav and button are readable and clickable at every checked size.
- Nothing scrolls horizontally.
- No console errors.
</pasted_content id="bb5d">

The second script represents the way I would love to see the transitions. So it's like the two of them are combined in the hero, but when scrolling happens instead of the laptop, I wish to see like the actual maps rotating. So in this case, the first one is The absolute first is Hyjin, the biggest battle royale, and then the second is the current Ribert Island and Zodiac with all the descriptions and things. But currently the two resurgence maps, there is only one picture. There is not like the actual map POIs like inside the game, but just the map from upwards, like general one: 

<pasted_content id="bb5d">
# Haldoren — "Laptop Dive" Portfolio Hero: Build Brief

Build a single-file (`index.html`, inline CSS and JS, no frameworks, no build step) one-screen portfolio hero for a fictional motion designer, **Haldoren**.

On load you see a photographic hero:
- a young man in a black leather jacket, white shirt and dark-red tie stands in a deep-green studio, holding a retro brick phone to his ear with his **right** hand and an open silver laptop in his **left**;
- a giant white "HALDOREN" wordmark sits *behind* him;
- a handwritten "motion-design" sits over the wordmark;
- a lanyard ID badge hangs from the top right.

When you scroll, a 5-second AI camera move (played in ~1.7 s) pushes into the laptop. The laptop floats out of his hand, turns square to camera and fills the view. Then the laptop screen plays a portfolio case video, framed by a punched paper ticket card, a short description and round prev/next buttons. Cases switch in place. "my studio" eases back out to the hero.

The page never scrolls. `html, body` are `height:100%; overflow:hidden`. Every interaction is captured (wheel, touch, keys, clicks).

---

## 1. Assets (use these exact URLs — do not download, re-host, crop or re-encode)

All images go through the images.higgs.ai wrapper:

```
HX(u) = 'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(u) + '&w=2048&q=85'
CF    = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/'
```

| Key | Raw result URL (wrap with HX unless noted) | What it is |
|---|---|---|
| `plate` | `CF + 'hf_20261111_001031_a09dc558-2c69-4e05-83a4-5f01ebdd1363.png'` | Hero photo, 3:2 (2048×1360): the man, the green studio, a black office chair and a white desk with mug and folders at the bottom-left. No text. |
| `casePlate` | `CF + 'hf_20261111_001031_4a7c3fd9-2168-4219-9736-096a17bbb0e2.png'` | Case photo, 3:2: the same silver laptop dead-centre and square to camera, black screen, on a green gradient (dark top `#1b4a34` → mint bottom). No person. |
| `cut` | `CF + 'hf_20261111_001143_ec356b1a-50a2-4b50-82fc-e346c914a406.png'` | Transparent PNG cutout of the man only, pixel-aligned with `plate`. |
| `badge` | `'https://images.higgs.ai/?default=1&output=webp&url=' + encodeURIComponent(CF + 'hf_20261111_001143_65c037e6-0768-4b12-9f17-17be132ce16b.png') + '&w=1200&q=85'` | Transparent PNG of a lanyard (white strap, silver swivel clip) holding an empty clear-plastic ID sleeve with a blank white card inside. |
| `trans` | `CF + 'hf_20261111_001144_2b054228-95af-41d5-922d-b02979fe485b.mp4'` (NOT wrapped) | Kling 3.0 clip, 1280×720, 24 fps, 5.04 s, no audio, single keyframe. First frame = hero (16:9 crop of `plate`), last frame = case (16:9 crop of `casePlate`). The camera pushes in, and the laptop floats out of his left hand, rotates and lands straight-on, filling the frame. |

Case screen videos (MotionSites previews, 16:9 mp4, on R2, `crossOrigin='anonymous'`, `muted loop playsInline`):

```
R2 = 'https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev/aaaf/'
```

| # | Video | Ticket title | Ticket rows | Description key | Description text |
|---|---|---|---|---|---|
| 1 | `R2+'vell-lookbook.mp4'` | VELL LOOKBOOK | STUDIO VELL / E-COMMERCE / 2026 | `// vell lookbook` | `— a runway lookbook where every look steps forward on scroll and the cart follows along.` |
| 2 | `R2+'vasari-vhs-hero.mp4'` | VASARI SHELF | VASARI ARCHIVE / PORTFOLIO / 2026 | `// vasari shelf` | `— a director’s archive told as a shelf of tapes: pull one out and its story plays.` |
| 3 | `R2+'living-portrait-hero.mp4'` | MINA PORTRAIT | MINA 3D / PERSONAL SITE / 2025 | `// mina portrait` | `— a 3D creator’s homepage where the portrait follows your cursor and pulls faces.` |

The descriptions use a curly apostrophe (’) and start with an em dash and a space.

## 2. Fonts

Google Fonts, self-hosted as latin woff2 (the standalone file embeds them as base64 `data:font/woff2` URIs):

```
https://fonts.googleapis.com/css2?family=Inter+Tight:wght@100..900&family=Caveat+Brush&family=Anton&display=swap
```

| Family | Usage |
|---|---|
| **Inter Tight** (variable 100–900) | All UI and the wordmark (weight 900), nav tags (650), badge card (800/700/600), descriptions (700/500), buttons (600) |
| **Caveat Brush** 400 | The "motion-design" handwriting |
| **Anton** 400 | The ticket titles |

Use `font-display:swap` for all three. Body uses `-webkit-font-smoothing:antialiased`.

## 3. Colour tokens

```
--green-900:#0b2f20  (html/body bg)
--green-800:#11402c  (ticket punch holes, next-button arrow)
--green-700:#1a5a40
--mint:#cfeee0       (next-button hover)
--ink:#0d0f0e        (text on white)
```

Stage background on desktop: `linear-gradient(180deg,#0c3523 0%,#14503a 45%,#9fd8bf 100%)`.

## 4. The scene frame (core technique)

Everything photographic lives in one absolutely positioned `.frame`. It is **1440×810 units** (exactly the video's 16:9 frame), with `transform-origin:0 0`. It is placed with a single `transform: translate(x,y) scale(s)` computed in JS (§7). Inside it, in z-order:

| z | Element | Placement |
|---|---|---|
| auto | `img.plate` | `left:0; top:-73.125px; width:1440px; height:956.25px`. The 3:2 photo is taller than 16:9. Its 16:9 crop that matches the video starts 104 px down on the 2048×1360 source, which is 73.125 units at 1440 wide. |
| 3 | `svg.wm` | Wordmark (§5.1) |
| 4 | `img.cut` | Same box as plate (`top:-73.125px`, 1440×956.25), so the man sits on top of the wordmark |
| 5 | `.badge` | Lanyard (§5.3) |
| 6 | `.script` | "motion-design" (§5.2) |
| 6 | `video.trans` | `inset:0; 1440×810; object-fit:cover; opacity:0` |
| 7 | `img.caseplate` | `left:0; top:-105.47px; 1440×956.25; opacity:0`. Its 16:9 crop starts at y=150 of 2048×1360. |
| 8 | `.screen` | Laptop display: `left:272.8px; top:102.7px; width:894.4px; height:604.7px; border-radius:3px; background:#000; overflow:hidden; opacity:0` |
| 9 | `.screen-hit` | Same rect, `cursor:pointer`, `display:none` until case mode (click = next case) |

Inside `.screen`:
- the three case `<video>`s, `position:absolute; inset:0; 100%×100%; object-fit:contain` (the display is taller than 16:9, so previews letterbox with thin black bars and are never cropped), `background:#000; opacity:0`;
- a glass sheen `::after` with `linear-gradient(115deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,0) 38%)`;
- a `.flash` white layer, opacity 0, z 2.

## 5. Hero elements

### 5.1 Wordmark "HALDOREN"

An inline SVG `viewBox="0 0 1440 260" preserveAspectRatio="none"`, positioned at `left:0; top:0; width:1440px; height:260px; overflow:visible`. Its single `<text x="14" y="214" textLength="1412" lengthAdjust="spacingAndGlyphs">HALDOREN</text>` uses Inter Tight 900, 268px, letter-spacing −6px.

The fill is a vertical linearGradient:

| Offset | Colour | Opacity |
|---|---|---|
| 0 | `#ffffff` | 1 |
| .5 | `#f1f5f3` | .9 |
| 1 | `#d7e6de` | .28 |

So the letters melt into the green at their feet. It sits *behind* the man cutout (z 3 vs 4), so his head overlaps the "D" and "O".

### 5.2 Handwriting "motion-design"

Caveat Brush 82px, `line-height:1`, white, letter-spacing −.5px, `transform:rotate(-8deg)`, `transform-origin:0 50%`, `text-shadow:0 2px 14px rgba(0,0,0,.18)`, z 6. It sits `top:148px` in frame units, on the **left**, across the bottom of "HAL" (left is set in §7 `fitHero`).

### 5.3 Lanyard badge

`.badge` is 582×1030 frame units, `transform-origin:288px 0` (it pivots at the strap top), default `left:986px; top:-165px`, `pointer-events:none`. It contains:

- `<img>` of the badge PNG, filling the box.
- `.card` over the blank card inside the sleeve. It is `left:172px; top:536px; 238×392`, `padding:20px 16px 0 16px`, colour `#141615`, Inter Tight:
  - `h4` "DESIGNER<br>CARD" — 30px / line-height .95 / weight 800 / letter-spacing −.5px.
  - `.yr` "2026" — absolute `right:16px; top:62px`, 11px/700.
  - `.role` "ART DIRECTOR // DESIGNER" — `margin-top:12px; padding-top:5px; border-top:1px solid #222`; 9.5px/700, letter-spacing .2px.
  - `.ph` photo, 92×112, `margin:12px auto`, radius 6, `background:#dfe4e1`. Its background-image is the **cutout** URL, with `background-size:471px 313px; background-position:-212px -16px` (a head-and-shoulders crop of the same man) and `box-shadow: inset 0 0 0 1px rgba(0,0,0,.06)`.
  - Four `.row`s. Each is flex, space-between, align flex-end, 9px/700, `padding:6px 0 3px`, `border-bottom:1.5px dotted #333`. The label is a `span`; the value is a `b` at weight 600:

    | Label | Value |
    |---|---|
    | NAME | E. HALDOREN |
    | FOCUS | MOTION DESIGN |
    | TG | @HALDOREN.MOTION |
    | EMAIL | HI@HALDOREN.STUDIO |
- `.hit`, the hover target over the card: `left:160px; top:470px; 262×440; pointer-events:auto; cursor:grab`.

## 6. Viewport-pinned UI (`.ui`, fixed, inset 0, z 20, pointer-events none)

`--n` is the viewport unit: `min(innerWidth/1440, innerHeight/900)` px on desktop, and `100vw/430` under 820px.

**Nav tags** (`.tag`) are white rectangles. They have:
- type: Inter Tight 650, `font-size: 16.5n`, `letter-spacing:-.02em`, colour `--ink`;
- box: `height: 37n`, `padding: 0 18n`, `white-space:nowrap`;
- shadow: `box-shadow: 0 3n 0 rgba(0,0,0,.18), 0 6n 14n rgba(0,0,0,.18)` — a hard 3n ledge plus a soft drop;
- hover: `translateY(-2n) rotate(-1.5deg)`, with the shadow growing to `0 5n 0 rgba(0,0,0,.22), 0 10n 18n rgba(0,0,0,.2)`. The transition is `.25s cubic-bezier(.2,.8,.2,1)`;
- active: `translateY(1n)` with the shadow `0 1n 0`.

They are positioned like this:

| Class | Text | Element | Position |
|---|---|---|---|
| `t1` | my studio | `<button>` | `left:30n; top:7n` |
| `t2` | portfolio | `<button>` | `left:233n; top:7n` |
| `t3` | contacts | `<a href="#contacts">`, default prevented | `right:244n; top:7n` |
| `t4` | discuss a project | `<a href="#discuss">`, default prevented | `right:32n; top:7n` |

**Centre logo** "HALDOREN" (a `<button>`): `left:50%; top:14n; translateX(-50%)`, weight 600, `19n`, letter-spacing .14em. It is `opacity:0` and fades in (`.4s`) only in case mode.

**Scroll hint** "scroll into the work", centred at `bottom:22n`:
- type: `12n`, letter-spacing .18em, uppercase, weight 600, opacity .85;
- before the text: a 1.5n × 22n line in `rgba(255,255,255,.35)`. Inside it a white 40%-tall bead drips top → bottom forever (`@keyframes drip{to{top:100%}}`, 1.6s `cubic-bezier(.6,0,.4,1)`);
- hidden with `visibility:hidden` in case mode and while busy.

### Case UI (desktop)

**Ticket** (top-right): `right:32n; top:98n; 348n × 182n`, white, radius 3n, `box-shadow:0 18n 40n rgba(0,0,0,.28)`, `padding:26n 34n 0 44n`, `transform-origin:50% 0`, starts at opacity 0. It contains:
- four punch holes, 21n circles in `--green-800` with `inset 0 2n 3n rgba(0,0,0,.35)`, 12n in from each corner;
- `h2` title in Anton 400, `50n`, line-height 1, letter-spacing −.01em, nowrap;
- `.rows`, `margin-top:8n`: three right-aligned lines, 700 / `12n` / letter-spacing .02em, `padding:4n 0 3n`, `border-bottom:1.5px dotted #2a2a2a`.

**Description** (left): `left:28n; top:326n; width:172n`:
- `.k` key line: 700 / `17n` / −.02em;
- `p`: `margin-top:14n`, `15n`, line-height 1.36, weight 500, `rgba(255,255,255,.92)`;
- `.num` "01 / 03": `margin-top:22n`, `12n`, letter-spacing .16em, 700, `rgba(255,255,255,.7)`.

Each child starts at opacity 0.

**Prev/next buttons** (`<button class="nav-case prev|next">`): at `bottom:150n`, prev at `left:95n`, next at `right:95n`. Each is a column with a 9n gap. They are opacity 0 and become visible in case mode with `.3s`. Each has:
- `.c`: a 50n circle with a `1.6px solid rgba(255,255,255,.9)` border, holding a 24n stroke-2 arrow SVG. Prev path: `M19 12H5M11 6l-6 6 6 6`. Next path: `M5 12h14M13 6l6 6-6 6`;
- a label "previous `<br>`case" or "next `<br>`case" (keep the space before `<br>`), 600 / `15n` / line-height 1.05, centred;
- next only: its circle is filled white with a `--green-800` arrow, and hover turns it `--mint`;
- hover on either: the circle scales to 1.08;
- prev gets `.dim` (opacity .45) on the first case.

## 7. Frame fitting (JS `pose(mode)`), called on load, on resize (glide removed) and on each transition

**Desktop (> 820px)**, with `cover = max(W/1440, H/810)` and `u = min(W/1440, H/900)`:
- **hero**: `s = cover`, `x = (W−1440s)/2`, `y = 0`. It covers the viewport and is top-anchored, so the wordmark is never cut.
- **case**: the whole laptop (frame y 79 → 762) must fit between the nav and the bottom.
  - Set `top = 66u` and `fit = (H − top − 28u)/(762−79)`.
  - If `fit ≥ cover`: `s = cover`, `y = min(0, max(H−810s, top−79s))`.
  - Otherwise: `s = fit`, `y = top − 79·fit`.
  - In both cases `x = (W−1440s)/2`.

**`fitHero(p)`** (desktop hero only) keeps hero UI inside the visible part of the frame:
- `vl = max(0, −x/s)`, `vr = min(1440, (W−x)/s)`, `pad = 18/s`.
- Wordmark: `left = vl + .6·pad`, `width = vr − vl − 1.2·pad`. The SVG stretches because preserveAspectRatio is none.
- Badge: `left = min(986, vr − pad − 417)`.
- Badge top: `vb = min(810, (H−y)/s)`, then `top = min(−165, vb − 56/s − 935)`. The whole card stays visible with ~56 px clear below it, and the strap simply runs further off the top on short screens.
- Script: `left = vl + pad + 70` (left side, over "HAL").

**Phone/tablet (≤ 820px)**:
- **hero**: `s = min(W/650, 0.62H/810)`, `x = W/2 − 805s`, `y = H − 790s`. The man is centred and bottom-anchored.
- **case**: the laptop sits at the **bottom** and the UI at the top.
  - `navH = 0.022H + 42 + 22`.
  - `uiBottom = 62 + ticketHeight + 18 + max(60, descHeight) + 14`.
  - `s = min((W−28)/905, max(0.2, (H − navH − uiBottom)/(762−95)))`, `x = W/2 − 720s`, `y = H − navH − 762s`.
  - The camera glides *down* slightly into the laptop and never jumps up.

`place(m)`:
- sets the transform;
- toggles the `m-case` class on both `.frame` and `.stage`;
- on mobile, writes `--mbs = mbadgeWidth/582` and `--th = ticketHeight` to `:root`.

`.frame.glide` adds `transition: transform var(--glide) cubic-bezier(.65,0,.35,1)`.

### Edge fades: one mask, animated with registered custom properties

Register `@property` for `--mt`, `--m0`, `--mb` and `--ms` as `<length>`, `inherits:true`.

Each layer gets its overhang beyond the 810 frame, so every layer fades at the same frame line:
- `plate`: `--o:73.125px; --ob:73.125px`;
- `caseplate`: `--o:105.47px; --ob:40.78px`;
- `trans`: 0 for both.

Apply to `.plate`, `.trans` and `.caseplate` (never to `.cut`, which keeps his head crisp):

```
mask-image:
  linear-gradient(180deg,
    transparent calc(var(--o,0px) + var(--m0)),
    rgba(0,0,0,.35) calc(var(--o,0px) + var(--m0) + var(--mt)*.37),
    #000 calc(var(--o,0px) + var(--m0) + var(--mt)),
    #000 calc(100% - var(--ob,0px) - var(--mb)),
    transparent calc(100% - var(--ob,0px))),
  linear-gradient(90deg, transparent 0, #000 var(--ms), #000 calc(100% - var(--ms)), transparent 100%);
mask-composite: intersect;   (-webkit-mask-composite: source-in)
```

The frame gets one class: `d-fade` on desktop or `m-fade` on mobile. The values are:

| State | `--m0` | `--mt` | `--mb` | `--ms` |
|---|---|---|---|---|
| Desktop hero | 0 | 0 | 0 | 0 (no fade) |
| Desktop case (`.d-fade.m-case`) | 0 | 110px | 60px | 170px |
| Mobile hero | 0 | 190px | 0 | 140px |
| Mobile case (`.m-fade.m-case`) | 48px | 40px | 70px | 140px |

Desktop case fades only become visible when the laptop has to shrink.

The variables transition over the same `var(--glide)` and easing as the transform, so the fades move with the camera and never pop.

Mobile stage:
- solid `#0b3b2a` (sampled from the top row of the hero photo);
- a `::before` layer with `linear-gradient(180deg,#1b4a34 0%,#1b4a34 55%,#2f6a50 80%,#7fb79d 100%)` (case colours) cross-fades in over 1.6s when `.stage.m-case` is set, which happens at the *start* of the dive.

## 8. Entrance (once; Web Animations; guard + failsafe)

Add `js` to `<html>` first. `.js .pre{opacity:0}` hides the nav tags, wordmark, script, badge and hint.

The entrance starts in a rAF when `document.fonts.ready` **and** the plate's load/error have both resolved, capped by a 2.5 s race, with an extra 4 s `setTimeout` failsafe. A `data-in` flag guards it so it runs once. Every animation uses `fill:'both'` and default easing `cubic-bezier(.2,.8,.2,1)`:

| Element | Keyframes | Duration | Delay | Easing |
|---|---|---|---|---|
| 4 nav tags | `opacity 0, translateY(-40px) rotate(-4deg)` → none | 700 | 120 + i·80 | `cubic-bezier(.3,1.5,.5,1)` (springy overshoot) |
| Wordmark | `opacity 0, translateY(60px), clip-path inset(100% 0 0 0)` → `inset(0)` (rises out of its own baseline) | 1100 | 260 | default |
| Script | `opacity 0, clip-path inset(0 100% 0 0)` → `inset(0)` (writes on left → right) | 900 | 1050 | `cubic-bezier(.5,0,.3,1)` |
| Badge | `0%: opacity 0, translateY(-120%) rotate(8deg)` → `60%: translateY(0) rotate(-3deg)` → `80%: rotate(1.6deg)` → `rotate(0)` (drops in on its strap and settles) | 1500 | 700 | default |
| Hint | opacity 0 → .85 | 600 | 1800 | default |

When the badge's drop finishes, an **idle sway** starts: `rotate(-1.1deg) ↔ rotate(1.1deg)`, 3200 ms, infinite, alternate, ease-in-out.

**Hover swing**: on `pointerenter` of `.hit` (hero mode only), run `rotate(0) → -6deg → 4deg → -2deg → 0` over 1400 ms, ease-out, with `composite:'add'`, so it layers on top of the sway.

## 9. Hero → laptop dive (`toCase`)

Triggers:
- wheel down (|deltaY| ≥ 18, 900 ms lock, `preventDefault` with `passive:false`);
- touch swipe up (≥ 40 px);
- `ArrowDown`, `PageDown` or `Space`;
- clicking "portfolio".

A `busy` flag blocks re-entry, and `body.busy` hides the hint.

1. **heroOut** (380 ms, `cubic-bezier(.5,0,.75,0)`, fill forwards):
   - the wordmark lifts to `translateY(-40px)` and fades;
   - the script fades;
   - the badge cancels its sway and flies up to `translateY(-110%) rotate(-6deg)` while fading.

   Wait 330 ms.
2. If reduced motion is on, or the clip isn't ready: `place('case')`, fade the caseplate in over 500 ms, and go to arrive.
3. Otherwise:
   - `trans.currentTime = 0; trans.style.opacity = 1`;
   - after two rAFs, hide the plate (`visibility:hidden`) so it can never ghost through faded edges;
   - fade the cutout 1 → 0 over 260 ms ease-out (a soft hand-off to the video, no pop);
   - set `--glide:1.6s`, add `.glide`, then `place('case')`, so the camera, the masks and the background all glide together.
4. Play the clip. The **eased speed curve** runs every rAF:

   ```
   p = currentTime / duration
   playbackRate = max(1.2, 1.8 + 2.4 · sin(π · min(p·1.08, 1)))
   ```

   It is slow at the start, peaks near 4.2× mid-move and eases into the landing, so the 5.04 s clip plays in **≈1.72 s**. Stop when `ended` or `p ≥ .995`.
5. Pause the clip, set the caseplate to opacity 1 (cancelling its animations), and hide the clip. The last frame and the caseplate are the same image, so the swap is invisible.

The transition clip is fetched whole into a Blob at load (`fetch → blob → URL.createObjectURL`), because Kling clips have one keyframe and streaming seeks stall. Set `transReady` on `loadeddata`; on a fetch error, fall back to the direct URL.

## 10. Arrive in case mode (`arriveCase`)

- Set mode `case` and add `body.is-case`:
  - the logo fades in;
  - the hint is hidden;
  - the nav-case buttons appear;
  - `.screen-hit` is enabled;
  - on mobile, the `t3`/`t4` tags get `visibility:hidden`.
- Keep the plate hidden and the cutout at opacity 0.
- Set `.screen` opacity to 1 and play a **flash** on it: opacity 0 → .55 → 0, 600 ms, ease-out.
- Video 1: `opacity 0, scale(1.06)` → `1, scale(1)`, 700 ms.
- `playOnly(0)` pauses every other video, rewinds and plays this one. **Only one screen video ever plays.**
- Call `caseIn(0, first)`:
  - ticket: `opacity 0, translateY(-60px) rotate(-6deg)` → (70%) `translateY(6px) rotate(1.2deg)` → none, 800 ms, delay 150. It drops in and settles like a hung tag;
  - description children: `opacity 0, translateY(14px)` → none, 600 ms, delay `250 + k·70`.
- Preload video 2. After 700 ms, release `busy` and remove `.glide`.

`fillCase(i)` writes the ticket title, the three rows, the key, the text and `NN / 03`, and toggles `.dim` on prev for `i === 0`.

## 11. Switching cases

- Next: wheel down, swipe up or left, `ArrowDown`, `PageDown`, `Space`, `ArrowRight`, the next button, or a click on the screen.
- Prev: wheel up, swipe down or right, `ArrowUp`, `PageUp`, `ArrowLeft`, or the prev button.
- Prev on case 1 calls `toHero()`. Next on case 3 wraps to case 1.

`swapTo(n)` runs these in order:
1. In parallel:
   - **caseOut**: the ticket goes to `opacity 0, translateY(-40px) rotate(4deg)` over 380 ms with `cubic-bezier(.5,0,.75,0)`; the description children go to `translateY(-10px)` and fade over 300 ms with stagger 40;
   - the old video fades over 350 ms.
2. Pause the old video.
3. Flash 0 → .35 → 0 over 420 ms.
4. The new video goes `opacity 0, scale(1.04)` → `1, scale(1)` over 500 ms.
5. `playOnly(n)`, `caseIn(n, false)` (ticket with no delay, description delay `80 + k·70`), and preload the next video.
6. Release `busy` after 520 ms.

## 12. Back to the hero (`toHero`)

Triggers: "my studio", the centre logo, or prev on case 1.

1. Run `caseOut`, pause all videos, and fade `.screen` out over 300 ms.
2. Remove `is-case`. Set `--glide:.9s` and `.glide`, then `place('hero')`.
3. Unhide the plate. Fade the cutout 0 → 1 over 700 ms, delay 150.
4. The caseplate goes `opacity 1, blur(0)` → `opacity 0, blur(12px)` over 800 ms with `cubic-bezier(.65,0,.35,1)`. At the same time the plate goes `scale(1.12) blur(8px)` → `scale(1) blur(0)` over 900 ms with `cubic-bezier(.2,.8,.2,1)`. Together they make a blurred zoom-out reveal.
5. After 250 ms, run **heroIn** (700 ms, fill forwards):
   - the wordmark rises from `translateY(40px)`;
   - the script writes on again (clip-path, delay 250);
   - the badge drops back in (`translateY(-110%) rotate(6deg)` → (70%) `translateY(0) rotate(-2deg)` → `rotate(0)`, 1100 ms), then the sway restarts.
6. Release `busy` after 1000 ms.

## 13. Small screens (≤ 820px)

- **Hidden from the frame**: the frame's wordmark, script and badge. Copies live in the fixed UI layer (`.m-only`).
- **Nav**: "my studio" top-left and "portfolio" top-right at 12px; "contacts" and "discuss a project" on a second row at `12px + 44n`. The tags are 13px, 30px tall, with 0 12px padding.
- **Mobile wordmark**: an SVG `viewBox 0 0 1440 240`, `text x=10 y=210 textLength=1420`, with the same gradient (bottom opacity .3). It sits at `left:3vw; width:94vw; top: 12px + 96n`.
- **Mobile script**: `right:6vw; top: 12px + 96n + 14vw`, 15vw, rotate −7deg, `text-shadow 0 2px 10px rgba(0,0,0,.2)`.
- **Mobile badge**: a `cloneNode` of the frame badge inside `.m-badge`. The box is `right:2vw; top: 12px + 96n + 9vw; width:27vw; height: 27vw·1030/582`, z −1. The inner badge stays 582×1030 internally with `scale: var(--mbs)` and `translate: calc(-288px + 13.5vw) 0`.
- **The man** is centred and bottom-anchored. The photo fades into the solid `#0b3b2a` from the top over 190 frame units, but the crisp cutout stays on top, so his hair is never faded.
- **Case mode**:
  - the logo is hidden;
  - the ticket is centred at `top:62px`, `width:min(86vw,360px)`, `padding 22px 26px 16px 36px`, with a 38px title, 11px rows and 15px holes;
  - the description is centred under the ticket at `top: 62px + var(--th) + 18px`, with a 15px key, 13.5px text and the counter hidden;
  - the laptop sits at the bottom;
  - the prev/next buttons form a row along the bottom (`bottom: safe-area + 2.2vh`): 42px circles, 20px arrows, single-line 12.5px labels (`<br>` hidden), prev at `left:6vw`, next at `right:6vw` mirrored.
- **Hint**: `bottom:18px`, 11px.

## 14. Reduced motion

`@media (prefers-reduced-motion:reduce)` sets `animation:none!important; transition:none!important` on everything. In JS (`RM`):
- the entrance just reveals everything;
- the sway and swings are skipped;
- the dive skips the clip and swaps the plates instantly;
- all other durations are multiplied by 0.

## 15. Copy and brand notes

All names are fictional: Haldoren, Vell, Vasari, Mina. The page carries no real logos (the laptop has no brand mark) and no real people.

Every string, exactly:
- **Nav and UI**: "my studio", "portfolio", "contacts", "discuss a project", "HALDOREN", "scroll into the work".
- **Hero**: "motion-design".
- **Badge card**: "DESIGNER CARD", "2026", "ART DIRECTOR // DESIGNER", "NAME", "E. HALDOREN", "FOCUS", "MOTION DESIGN", "TG", "@HALDOREN.MOTION", "EMAIL", "HI@HALDOREN.STUDIO".
- **Case buttons**: "previous case", "next case".
- **Cases**: the ticket and description strings from the table in §1.

Title: `Haldoren — Motion Design Portfolio`.
</pasted_content id="bb5d">
