Label: wayfinder:map

# CompHub cinematic landing page

## Destination

A build-ready spec for the CompHub landing page: one continuous, cinematic 30 fps scroll film (doors with the CH split → COMPHUB hero over Hajin → a POI route through Hajin, Rebirth Island and Zodiac → the Twitch laptop → partner/how-it-works → CTA, the film never stopping behind any section), with every asset, scene and section decided, ready to hand to `/to-spec`.

## Notes

- **Domain:** competitive Call of Duty: Warzone tournaments. CompHub is the **Organizer**; The Last Safe is the **Host Partner** (runs tournaments in their Discord, scored by the WZLabs bot, and streams them on Twitch). Vocabulary lives in `GLOSSARY.md`.
- **Skills to consult:** `grilling` + `domain-modeling` for grilling tickets; `prototype` for prototype tickets; `research` for research tickets; `design-taste-frontend` / `impeccable` and the `threejs-*` skills when a ticket touches visuals or the 3D stack.
- **Standing decisions (from the charting grill):**
  - Brand: black / white / cyan; "CH" mark + COMPHUB wordmark; realistic Operator for cinematic scenes, chibi Operator for explainers.
  - References: Summit/Harborlux hero (doors → aerial → tilt/pull-back → parallax layers, giant word letter-reveal, figure rising with back to camera, glass "dynamic island" pill nav) and Haldoren "Laptop Dive" (camera push into an object, content swaps in place).
  - Hero over a Warzone BR map (Hajin) instead of a city, the Operator on a rooftop looking over it.
  - Third reference, Verane "Skyline", is the bridge between the two. All three briefs are in [references/](references/).
  - Story (user, 2026-11-19, supersedes the visor dive): Summit doors open with the CH mark splitting (C left, H right) → Hajin hero with the Operator from behind → pull back through a three-pane window into a dark room where the Operator **faces the viewer** and the window shows the maps (Hajin → Rebirth Island → Zodiac, each with its description, text only, no photo boxes) → dive into a **smaller laptop** playing The Last Safe's Twitch (live, else the last VOD; click → Twitch) → plain sections on the same ground and gutter.
  - Scroll model and look: see the scroll prototype decision (one chained 30 fps film, game-trailer cinematic, live overlays only). The real logo is `assets/brand/comphub-logo.png`.
  - Assets: prompts follow the downloaded skills `C:\Users\chahb\Downloads\Animation Skill\3D Animations\.claude\skills\3d-animation\` and `C:\Users\chahb\Downloads\animated-short-film\animated-short-film\.claude\skills\animated-short-film\`. Generation runs locally if the generator ticket succeeds, otherwise the user runs it. All map art is original (see Decisions so far); `assets/maps/` is for study only.
  - CTAs: two 3D buttons, The Last Safe's Discord (join) and Twitch (watch). No pricing or entry-fee claims on the page (see Decisions so far).
  - Languages: EN, IT, FR, ES, DE, matched to the browser language, EN fallback.
  - Existing stack seed: `comp-landing-3d/package.json` (three, R3F, drei, postprocessing, gsap, lenis); no framework scaffold yet.
- **Tracker:** local markdown; this folder isn't a git repo, so research findings go in `.scratch/comphub-landing/research/`.

## Decisions so far

<!-- one line per resolved ticket: [title](issues/NN-slug.md): gist -->

- [Can a paid-entry tournament site use official Warzone map imagery?](issues/01-map-imagery-rights.md): no, not without an Activision licence. Use original art plus text names and a non-affiliation disclaimer. Activision also requires Warzone tournaments to be free entry.
- [What are wzlabs.it and The Last Save, and where should each CTA point?](issues/02-partner-and-cta-destinations.md): the partner is The Last Safe. The CTAs are two 3D buttons, their Discord and their Twitch. No pricing on the page; wzlabs.it is not a CTA.
- [Original AI-generated map art, or seek an Activision licence for the real maps?](issues/06-map-art-source.md): original art made to look really close to each map, through detailed prompts only. Official images are never used as AI input and never ship.
- [What tournaments have been played, and what public data can the page show?](issues/09-tournament-history.md): no history on the page. It shows only upcoming WZLabs tournaments as they're posted, plus The Last Safe's Twitch (live, else the last VOD). Maps stay pure cinematic scroll; WZLabs has a public JSON API (server-side fetch needed).
- [Does the scroll-scrubbed hero → visor dive → step-switched maps model feel right?](issues/03-scroll-model-prototype.md): no. Two prototypes later, the page is one pre-rendered, chained 30 fps film scrubbed by scroll, game-trailer cinematic, with the real logo docking top-left, a continuous POI route across the three maps, both Operators animated, and only live UI layered on top.
- [Set up a free local image and video generator Claude can drive](issues/10-free-local-generator.md): done. ComfyUI + Wan 2.2 14B first/last-frame on the RTX 4070 SUPER renders a 5 s, 720p, 30 fps (RIFE) segment in about 6 min, identity held in the Operator turnaround test; Claude drives it via `tools/comfy/wan_flf.py`. Stills come from FLUX.2 Klein 4B via `tools/comfy/klein_image.py`: about 10 s per 720p still, with reference editing from the Operator sheet (see ticket 05's Progress).
- [How does the laptop know The Last Safe is live, and find their last VOD?](issues/07-twitch-live-or-last-vod.md): one cached server endpoint (`/api/live`) combines WZLabs' upcoming tournaments with Twitch live/last-VOD. The page needs a host that runs functions. The Twitch link sits on the laptop bezel, never over the player (Twitch rule). The user sets up a Twitch dev app and emails WZLabs.

- [Cut assets/maps down to a small study set](issues/11-asset-cleanup.md): 147 items went to the Recycle Bin, and 35 POI study images are kept. Claude makes the keyframes locally; only the chibi Operator goes to Google Flow.

## Not yet specified

- **Framework and build setup**: Next.js vs Vite SPA, hosting, and whether R3F is still needed (the round-2 prototype is plain rAF + DOM layers). Hangs on the scroll-model verdict and on where the Twitch live/VOD lookup runs.
- **Mobile and low-power behaviour**: what the cinematic scroll degrades to on phones, reduced-motion users and slow connections; a performance budget.
- **Localisation mechanics**: who writes and checks the IT/FR/ES/DE copy, how detection and a manual switcher behave, and where strings live.
- **Brand files**: the CompHub logo is in hand (`assets/brand/comphub-logo.png`); a clean vector and a 3D version of it are still to come. The Last Safe's logo and how co-branding sits in the partner section wait on the user supplying the files (their Twitch and Instagram avatars are the only public versions).
- **Legal footer**: the Activision disclaimer wording is drafted in the map-rights research; the rest of the footer (CompHub contact, privacy) is still open.
- **Analytics and SEO**: what to measure on CTA clicks; meta/OG for five languages.
- **Live feed details**: whether the laptop switches to a partner's channel when an upcoming event streams there or always shows `thelastsafe`; whether to list all upcoming WZLabs events or only The Last Safe's; the phone layout under Twitch's 400×300 player minimum.

## Out of scope

- The tournament registration, payment and scoring flow itself, including pricing and entry fees: it lives on The Last Safe's side (Discord and the WZLabs bot), not on this page.
- Whether paid-entry Warzone tournaments are allowed under Activision's rules: a question for the Host Partner and a lawyer, not for this page.
- Building the page: this map ends at a spec, then hands off to `/to-spec` → `/to-tickets` → `/implement`.
