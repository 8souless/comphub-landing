Type: prototype
Status: resolved
Blocked by:

# Does the scroll-scrubbed hero → visor dive → step-switched maps model feel right?

## Question

Build a rough, throwaway page with placeholder frames (the existing scraped map shots and the Operator PNG are enough) to settle:

- Scrubbing: does scroll-scrubbed video (re-encoded so every frame is seekable) feel smooth with Lenis, or should the hero be layered stills and parallax driven by GSAP/R3F instead? Compare both on a mid-range laptop and a phone.
- Hand-off points: where scroll stops scrubbing and starts stepping (snap per map), and whether the dive into the visor reads as continuous.
- Map showcase: does stepping Hajin → Rebirth Island → Zodiac in place, with descriptions, feel like the Haldoren reference?
- Rough cost: frame/video sizes and load time that the real assets would need.

Asset: link the prototype folder here when it exists.

**Asset:** [`comp-landing-3d/prototype-scroll/`](../../../comp-landing-3d/prototype-scroll/index.html) (PROTOTYPE, throwaway, placeholder official imagery: never ships). Run `npm run prototype:scroll` from `comp-landing-3d/`, then open `http://localhost:5178/?variant=A`; the server also prints a LAN URL for the phone. Switch variants with the yellow bar or ←/→:

- `A`: scroll-scrubbed `<video>` (all-intra H.264; `&gop=1` swaps in a normal-GOP encode for comparison)
- `B`: layered stills + parallax on a scrubbed GSAP timeline (doors, plate, giant word, Operator rising, scale into the visor)
- `C`: canvas image sequence (210 WebP frames)
- Toggles: `&lenis=0` (native scroll), `&maps=scrub` (scrubbed map transitions instead of snap steps)

Agent-side observations (desktop Chromium, local server, 1024×768): all three run with no console errors; A seeks average ~1–2 ms with all-intra; the maps snap lands exactly on each step; the hand-off to plain sections works. Placeholder cost for 7 s at 720p: A all-intra 6.6 MB, A normal-GOP 0.9 MB, C frames 9.8 MB, B stills 0.8 MB. **Not yet judged:** feel on a mid-range laptop and a phone (the HITL half of this ticket).

## Round 2 (2026-11-19)

User feedback on v1: none of the three variants. Make it one cinematic scroll, with no images dropped into boxes; the whole background and layout should be one uniform, immersive scene. Combine the two references (Summit/Harborlux and Haldoren), unified through a third (Verane "Skyline"). All three briefs are saved in [references/](../references/). Two screen recordings of Summit and Skyline were shared (local only, not copied).

Story the user asked for:

1. **Summit opening:** doors open, and the CH logo splits on the seam, the C leaving with the left door and the H with the right. Then the aerial, the tilt to the Hajin skyline, the giant word, and the Operator rising with his back to camera.
2. **Skyline continuation:** the camera pulls back through a three-pane window into a dark room. The Operator now **faces the viewer**, and the window behind him shows **the maps** (Hajin → Rebirth Island → Zodiac) instead of a skyline.
3. **Haldoren dive:** into a **smaller laptop** (not full-screen) that shows The Last Safe's Twitch. Live when they're live, otherwise the **last VOD**. Clicking it goes to Twitch.

**Asset v2:** [`prototype-scroll/index.html`](../../../comp-landing-3d/prototype-scroll/index.html) (v1 kept as `v1-variants.html`). Run it the same way as before and open `http://localhost:5178/`. Pure rAF, no libraries: an intro clock plus a smoothed scroll clock (τ 0.187 s), one sticky stage, and Verane's window pull-back maths with the view always covering the visible window. Map info is text-only on the shared gutter. The prev/next buttons and snapping stop on each map and on the laptop. The laptop uses the Twitch embed (`thelastsafe`), muted autoplay, with `LIVE` / `LAST VOD` badges. `?vod=<id>` previews the VOD state.

Agent-side checks: at 1024×768 and 375×812, the doors and CH split, the hero, the push, the pull-back, all three maps, the laptop morph and the Twitch embed all render. The embed loaded and reported OFFLINE at test time. There are no console errors and no horizontal scroll. Bug found and fixed on the way: `overflow-x:hidden` on body broke the sticky stage.

Constraints for the asset prompts (ticket 05):
- **Door plate:** two halves with a centre seam, and the CH mark split exactly where the C meets the H.
- **Hero layers** (Summit-style, matched 16:9):
  - sky/back
  - Hajin city mid with a transparent sky
  - Operator from behind at a rooftop railing, as a cutout
  - an aerial still, plus a tilt clip whose last frame equals the stacked layers
- **Room plate** (Verane-style): a dark room, three-pane window glass in flat chroma colour, lit steps, and the window bbox recorded.
- **Operator facing camera:** a full-body cutout on the steps.
- **Laptop:** CSS is enough, or a plate with a flat-colour screen.
- **Map plates:** three, 16:9, filling the window.

**Open:** the user's verdict on feel (laptop and phone). The CH mark here is a hand-traced SVG stand-in; the original logo file is still needed.

## Answer

Decided by the user, 2026-11-19, after round 2. **Neither DOM layering nor CSS-drawn scenes:** both prototypes read as "cropped Operator and images placed on a page". The landing page is **one continuous, pre-rendered cinematic film at 30 fps, scrubbed by scroll**, so every scene and frame is controlled. On top of it sit only the things that must be live: the logo and wordmark, nav, text, tournament data, buttons, and the Twitch laptop screen.

- **Technique:** a chain of generated clips, where each clip's **first frame equals the previous clip's last frame** (start/end-frame image-to-video), joined into one film. Scroll maps to a frame index at 30 fps, with a canvas frame sequence or an all-intra encode (both measured in round 1). Overlays switch on frame ranges. No static rectangles, no blue empty fills: **the background is always the film** (maps, POIs, modes, tournaments), all the way down the page, including the sections.
- **Look:** **game-trailer cinematic**, photoreal-leaning, sharp, not blurry. The realistic Operator carries the cinematic scenes; a **chibi Operator** (to be designed) appears in explainer moments. Both are **animated**, never static cutouts.
- **Hero:** the real logo ([assets/brand/comphub-logo.png](../../../assets/brand/comphub-logo.png): CH mark + COMPHUB wordmark + `///` rule) replaces "Drop into HAJIN". The doors still split the CH (C left, H right). On scroll, the logo and name **dock to the top-left and stay animated**.
- **Route:** scrolling travels through **points of interest**: Hajin (battle royale) → Rebirth Island → Zodiac, and back up the same way, with every transition continuous. The Operator always stands somewhere that **exists in the map**, never in an invented room.
- **Kept from round 2:** the Summit opening, the facing-camera Operator, the maps-as-story idea, the smaller laptop with The Last Safe's Twitch (live, else the last VOD), text-only info with no photo boxes, one gutter.
- **Constraints for production:**
  - 30 fps at least 720p, 1080p on desktop.
  - The runtime decides the weight: 60 s ≈ 1,800 frames, which at 720p is about 55 MB as all-intra MP4. So the film loads in segments, and phones get a smaller tier (see the mobile fog).
  - Every clip boundary must be frame-identical.
- **How assets get made:** prompts follow the downloaded `3d-animation` skill (style key → sheets → timed blocks) and the `animated-short-film` skill (identity vs place separation, causal beats, repair table). The user's PC (RTX 4070 SUPER, 12 GB) can run a free local generator, which Claude can then drive itself (see the generator ticket). Answer: the chosen technique per segment, plus the observed constraints (resolution, frame count, video length) that the asset prompts must meet.
