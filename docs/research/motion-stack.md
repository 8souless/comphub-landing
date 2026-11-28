# Motion stack for the acts below the hero (research, 2026-11-25)

Scope: how to animate acts desk / maps / teams / faq / partners / footer, which run after `html.is-released`
(normal document scroll + Lenis). The fixed hero stage keeps its own WAAPI engine in `src/motion/`; nothing here touches it.

## 1. Decision (TL;DR)

| Job | Tool | Why |
|---|---|---|
| Scroll-linked work: scrub, pin, parallax, masked/clip reveals, counters, horizontal pan | **GSAP core + ScrollTrigger** (lazy chunk, loaded on first release) | Only tool with pin + scrub + refresh/resize bookkeeping, `matchMedia`, `context().revert()` for the unrelease cycle |
| Text splits (lines/words/chars, masked line reveals) | **GSAP SplitText** (same chunk) | v3.15 rewrite: `mask`, `autoSplit`, `onSplit`, auto aria, revert; 3.8 KB gz |
| Smooth scroll | **Lenis** (already installed, 1.3.28) | Keep. Feed `ScrollTrigger.update` from it |
| Simple "enter viewport -> fade/translate" | **Keep `reveal.ts` + CSS** (IntersectionObserver + transition) | Zero JS cost, already tested, reduced-motion safe |
| Marquee | **CSS keyframes** (transform only) | Needs no JS; pause on hover/reduced-motion in CSS |
| **Motion (motion.dev) `motion` package** | **Do not ship** | See section 3 |

Final stack: `gsap@3.15.1` (adds ~51 KB gz, lazy), `lenis` (existing, 5.5 KB gz), existing WAAPI engine for the hero.

## 2. Facts verified today

- `npm view gsap`: **3.15.1**, license "Standard 'no charge' license" (https://gsap.com/standard-license). Since the Webflow acquisition (2025) all former Club plugins incl. **ScrollTrigger-adjacent paid ones, SplitText, MorphSVG, ScrollSmoother** are free for commercial use. Not OSI/MIT: it is "free to use", you may not use it to build a competing visual no-code animation tool. Fine for a landing page. `npm i gsap` ships everything (`gsap/ScrollTrigger`, `gsap/SplitText`). Sources: webflow.com/blog/gsap-becomes-free, github.com/greensock/GSAP README.
- `npm view motion`: **14.14.0**, MIT (vanilla package; Framer Motion lineage; React API lives in `motion/react`).
- `npm view lenis`: **1.3.28**, MIT (same as installed).
- Measured with esbuild `--bundle --minify` + `gzip -9` (scratchpad, motion@14.14.0 / gsap@3.15.1 / lenis@1.3.28):

| Import | min | gzip |
|---|---|---|
| `gsap` core | 72 KB | **28.5 KB** |
| `gsap/ScrollTrigger` (needs core) | 45 KB | **18.6 KB** |
| `gsap/SplitText` | 8 KB | **3.8 KB** |
| **GSAP trio total** | | **~51 KB** |
| `lenis` | 19 KB | 5.5 KB |
| `motion` `animate` (hybrid) | 77 KB | 28.4 KB |
| `motion/mini` `animate` | 9.7 KB | 3.7 KB |
| `motion` `scroll` | 9.9 KB | 4.3 KB |
| `motion` `inView` | 1.2 KB | 0.6 KB |
| `motion` animate+scroll+inView+stagger | 85 KB | 31.8 KB |

- `gsap.min.js`, `ScrollTrigger.min.js`, `SplitText.min.js`: **0 uses of `eval` / `new Function`**, so `script-src 'self' + hashes` is enough once bundled by Vite into a same-origin chunk. Nothing injects `<style>` elements or `<script>` (grep: no `<style`, `createElement("style"`, `insertAdjacentHTML`).

## 3. Why not Motion for this page

- Everything Motion would do here (scroll-linked, inView, stagger, spring) GSAP already does, and ScrollTrigger pinning has no Motion equivalent. Two engines = two cleanup models, two reduced-motion paths, +4-30 KB.
- `motion/mini` (3.7 KB) is WAAPI-only, which is what the hero engine already is; adds nothing. `motion` hybrid `animate` is 28 KB gz.
- Motion's `scroll()` can use native `ScrollTimeline` (compositor) for plain progress links, but pinned/scrubbed sections would still need ScrollTrigger. Revisit only if we drop pins entirely: then `motion/scroll` + `inView` (about 5 KB total) replaces GSAP and saves ~46 KB.
- Escape hatch: if the first-load budget (section 8) is blown, the fallback plan is "CSS scroll-driven animations (`animation-timeline: view()`) with `@supports` + the existing IO reveal", not Motion.

## 4. CSP compatibility (strict, verified empirically)

Current policy (Astro `security.csp`, emitted as `<meta http-equiv>`): `default-src 'self'; ... script-src 'self' 'sha256-...'; style-src 'self'` (no `'unsafe-inline'`, no separate `style-src-attr`, so `style-src-attr` falls back to `style-src` = **blocks markup `style="..."` and `setAttribute('style', ...)`**).

MDN (style-src-attr): blocked = `el.setAttribute("style", ...)` and `el.style.cssText = ...`; allowed = `el.style.display = ...` (direct property writes). `setProperty()` is not mentioned on MDN.
**Empirical test** (Chromium, page served with `default-src 'self'; script-src 'self'; style-src 'self'`; real GSAP 3.15.1 + ScrollTrigger + SplitText):

- `el.style.opacity=`: works. `style.setProperty('--x', ..)`: works. **`style.cssText='color:red'`: also works in Chromium** (MDN says it should be blocked; do not rely on it). `setAttribute('style', ..)`: **blocked** (violation `style-src-attr`).
- A full run of `gsap.to` (x/scale/width, transform), `ScrollTrigger` with `pin:true, scrub:true`, `refresh()`, `kill(true)`, `clearProps:'all'`, `SplitText.create(..., {type:'lines,words,chars', mask:'lines', autoSplit:true})` produced **zero** `securitypolicyviolation` events and the animation applied (32 chars split).
- So: **CSSOM writes are fine; markup/`setAttribute` style attributes are blocked**. Confirmed the rule stated in the brief.
- Residual risk: GSAP uses `style.cssText` in 3 places (temp unit-conversion div at init, `clearProps:'all'`, ScrollTrigger pin revert / `markers`). Chromium allows it, MDN says Firefox/Safari may not. Rules: never use `markers:true` in prod, never `clearProps:'all'` (list props: `clearProps:'transform,opacity'`), keep the pin set small. **Firefox and WebKit were not tested** (Playwright binaries for them are not installed here). Add a Playwright firefox/webkit project that loads `/`, releases, scrolls, and asserts no `securitypolicyviolation` and no console errors before shipping.
- Initial hidden states must stay in CSS classes (as `.js .reveal` does), never inline styles from Astro markup. Use CSS custom properties set from JS (`el.style.setProperty('--p', v)`) for progress-driven CSS.

## 5. Lenis + ScrollTrigger

Canonical (Lenis README, used in e.g. midudev/mcp-higgsfield-landing, AlexKim71/ford-gt, found via `gh search code`):

```ts
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));   // one loop
gsap.ticker.lagSmoothing(0);
```

Our `smooth.ts` uses `autoRaf: true` (Lenis owns its rAF). Two options:
1. **Recommended, minimal:** keep `autoRaf: true`, add `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.lagSmoothing(0)`. Scrubbed tweens are rendered by GSAP's own ticker; ScrollTrigger just needs the updated scroll position each frame. Avoids changing the tested smooth module's loop contract.
2. Switch to ticker-driven raf (`autoRaf:false`) if scrub shows frame lag in profiling (one rAF, strictly ordered).
Never run both `autoRaf` and `lenis.raf` from the ticker.

Needed changes in `smooth.ts`: expose `onScroll(cb): () => void` (wraps `lenis.on('scroll')`/`off`) on `Smooth`, add `on` to `LenisLike`. When Lenis is disabled (reduced motion or `?lenis=0`) there is native scrolling, and ScrollTrigger needs nothing. Do not use `ScrollTrigger.scrollerProxy` (Lenis scrolls the real document). Use `data-lenis-prevent` on any inner scrollers (FAQ panel, maps sidebar, dialog).

## 6. prefers-reduced-motion and release mode

- Reduced motion: `gsap.matchMedia()` with two conditions `{ ok: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)' }`. Build all triggers only inside `ok`. `reduce` branch: nothing (content visible; `reveal.ts` already marks `.reveal` as `is-in`; the `.js .reveal` CSS has a reduce override). `matchMedia` auto-reverts and rebuilds if the preference flips at runtime.
- Release interplay (`release.ts` events): before release the acts sit under the fixed stage (`html:not(.is-released) .acts {margin-top:100vh}`), the document does not scroll, so **ScrollTrigger must not exist yet** (pin-spacer and start/end measurements would be wrong).
  - `RELEASE_EVENT`: lazy `import('./scroll-acts')`, `init()`: after layout and fonts are ready (`await document.fonts.ready` plus one rAF), build the `gsap.matchMedia` context, then `ScrollTrigger.refresh()`.
  - `UNRELEASE_EVENT`: `dispose()` = `mm.revert()` (reverts tweens, kills triggers, removes pin-spacers, restores inline styles via CSSOM, reverts SplitText), `lenis` unsubscribe. `withRelease.back()` calls `resetScroll()` first, so scroll is already 0 when the event fires. Make `dispose` idempotent and `init` re-entrant (guard against rapid release/unrelease: keep a token, ignore stale async imports).
  - Re-release re-runs `init()` from scratch (no cached trigger state). Call `ScrollTrigger.clearScrollMemory()` on dispose so a later `history.scrollRestoration` does not jump.
- `ScrollTrigger.config({ ignoreMobileResize: true })` (mobile URL-bar resize stops constant refresh). Refresh on `fonts.ready`, and on image/video `loadedmetadata` of act media, with one debounced `ScrollTrigger.refresh()`.

## 7. Integration plan

Files (all inside `src/motion/`; keep each under 400 lines):
1. `scroll-acts.ts`: `export function initActs(deps): { dispose(): void }`. Registers plugins, builds `gsap.matchMedia()`, calls effects from `effects/*.ts`.
2. `effects/` one small module per effect (section 9), each `(root: Element, ctx) => void` run inside the matchMedia context so cleanup is automatic.
3. `smooth.ts`: add `onScroll` (above).
4. `boot.ts`: in the existing release wiring (line ~170, where `createSmooth`/`createRail` load) add `document.addEventListener(RELEASE_EVENT, ...)` / `UNRELEASE_EVENT` that dynamic-imports `./scroll-acts` and calls `init` / `dispose`. Do **not** import gsap in the boot chunk.
5. Markup: opt-in via data attributes (`data-fx="split-lines"`, `data-fx="parallax" data-speed="0.2"`, `data-fx="pin"`), so Astro components stay declarative and effects find targets with `root.querySelectorAll('[data-fx~=...]')`.
6. CSS: initial states under `.js` + `html.is-released [data-fx=...]`, nothing inline. Wrap `.reveal` elements that GSAP now owns with `[data-fx]` and skip them in `reveal.ts` (`:not([data-fx])`) to avoid two systems on one node.
7. Tests (vitest, jsdom mock gsap): init/dispose idempotence, reduced-motion branch builds nothing, unrelease reverts. Playwright: release, scroll through each act, no CSP violations, no console errors, pin-spacers gone after unrelease; run on chromium + firefox + webkit.

Init order (on release): `lenis started` (existing) -> `fonts.ready` -> `gsap.registerPlugin(ScrollTrigger, SplitText)` -> `ScrollTrigger.config` -> `lagSmoothing(0)` -> `smooth.onScroll(ScrollTrigger.update)` -> `matchMedia.add` (effects) -> `ScrollTrigger.refresh()`.
Cleanup order (on unrelease): `mm.revert()` -> unsubscribe lenis -> `ScrollTrigger.clearScrollMemory()` -> drop module refs (module stays cached; cheap).

## 8. Performance budgets

- JS: GSAP chunk (core+ScrollTrigger+SplitText) **<= 52 KB gz**, loaded only after release (not on hero critical path); effects code **<= 8 KB gz**; total post-release JS added **<= 60 KB gz**. Hero first load unchanged (verify with `npm run build` size diff).
- Runtime: scroll frame **<= 8 ms** main-thread (profile: Lenis + ScrollTrigger + onUpdate); no long tasks >50 ms during scroll; no layout reads inside `onUpdate` (use `gsap.quickSetter`/`quickTo`, `gsap.set`, never `gsap.to` in scrub callbacks).
- Animate **only `transform`, `opacity`, `clip-path`** (and CSS vars read by those). No `top/left/width/height`. `will-change` only on pinned/parallax nodes during their active range (`onToggle`), not globally.
- At most **2 pins** and **~12 ScrollTriggers** total; **<= 40 SplitText chars/lines elements animated at once** (split `lines` or `words` for long text, `chars` only for headings <= 40 chars; `revert()` after the reveal completes).
- CLS = 0 (pin-spacer is accounted at refresh; reserve media heights with `aspect-ratio`). INP unaffected (no handlers beyond Lenis). Mobile (<=768 px): drop parallax and char splits, keep line reveals and one pin max (via a `matchMedia` condition).
- Video scrub (if used): prefer an image sequence/canvas or pre-encoded all-intra (GOP 1) MP4 for smooth seeking; the existing `camera-*` demux code is the right basis. Cap scrub video at 1080p, <= 8 MB, `preload="auto"`, set `currentTime` through `gsap.quickTo`/rAF-throttled setter, not per scroll event.

## 9. Effects menu (10 reusable effects, with sketches)

All run inside the `gsap.matchMedia` `ok` context, so reduced motion = no effect and cleanup is automatic. `ScrollTrigger.batch` and `gsap.utils.toArray` are core. `S = ScrollTrigger`.

1. **Masked line reveal (SplitText)**
```ts
SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true,
  onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: .9, ease: 'power4.out', stagger: .08,
    scrollTrigger: { trigger: h, start: 'top 85%', once: true } }) });
```
2. **Word-by-word scrubbed text fill** (opacity .2 -> 1 as you scroll)
```ts
const s = SplitText.create(p, { type: 'words' });
gsap.fromTo(s.words, { opacity: .2 }, { opacity: 1, stagger: .1, ease: 'none',
  scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 40%', scrub: true } });
```
3. **Pinned section with scrubbed timeline** (act intro that holds while cards cycle)
```ts
const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
  trigger: sec, start: 'top top', end: '+=150%', pin: true, scrub: .5, anticipatePin: 1, invalidateOnRefresh: true } });
tl.from(card1, { opacity: 0, y: 40 }).to(card1, { opacity: 0 }).from(card2, { opacity: 0, y: 40 });
```
4. **Parallax layers** (per-element `data-speed`)
```ts
els.forEach((el) => gsap.to(el, { yPercent: -(+el.dataset.speed! * 100), ease: 'none',
  scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
```
5. **Clip-path image reveal** (masked reveal, compositor-friendly)
```ts
gsap.fromTo(img, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'expo.out',
  scrollTrigger: { trigger: img, start: 'top 80%', once: true } });
```
6. **Scrubbed video / image-sequence** (MotionSites hallmark; pin + progress -> `currentTime`)
```ts
const set = gsap.quickSetter(video, 'currentTime');
S.create({ trigger: sec, start: 'top top', end: '+=300%', pin: true,
  onUpdate: (s) => set(s.progress * video.duration) });   // video must be all-intra / canvas sequence
```
7. **Staggered card/batch entry**
```ts
S.batch('.card', { start: 'top 88%', onEnter: (b) => gsap.fromTo(b, { y: 32, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, overwrite: true }) });
```
8. **Horizontal scroll panel** (maps/teams rail)
```ts
const track = sec.querySelector('.track')!;
gsap.to(track, { x: () => -(track.scrollWidth - innerWidth), ease: 'none', scrollTrigger: {
  trigger: sec, pin: true, scrub: 1, end: () => '+=' + (track.scrollWidth - innerWidth), invalidateOnRefresh: true } });
```
9. **Velocity-reactive marquee** (CSS animation for base, GSAP only adds scroll skew/speed; pure CSS if no reaction needed)
```css
.marquee__track { display:flex; width:max-content; animation: marquee 30s linear infinite; }
@keyframes marquee { to { transform: translateX(-50%); } }   /* content duplicated once */
@media (prefers-reduced-motion: reduce) { .marquee__track { animation: none; } }
```
```ts
S.create({ onUpdate: (s) => gsap.to(track, { timeScale: 1 + Math.abs(s.getVelocity()) / 800, overwrite: true, duration: .3 }) }); // only if track is a gsap tween instead of CSS
```
10. **Number counter + scroll progress rail / section theming**
```ts
const o = { v: 0 }; gsap.to(o, { v: target, duration: 1.6, ease: 'power2.out', snap: { v: 1 },
  onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString()), scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
S.create({ trigger: act, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => root.toggleAttribute('data-act-active', s.isActive) }); // CSS reads the attribute
```
Bonus (cheap): header hide/show via `S.create({ onUpdate: (s) => nav.classList.toggle('is-hidden', s.direction === 1 && s.scroll() > 200) })`; link the existing `rail.ts` progress to `S.create({ onUpdate })` instead of its own scroll handler if that reduces listeners.

## 10. How MotionSites-style pages are put together (synthesis; no source describes motionsites.ai itself)

Searches found no write-up of motionsites.ai specifically; the pattern below is the common stack of this genre (Lenis README, Codrops "Building Horeca", GSAP "video on scroll" demos, public repos):
- **Smooth scroll:** Lenis, synced with ScrollTrigger as above.
- **Scrubbed video:** a pinned section; `ScrollTrigger` progress sets `video.currentTime` (or draws an image sequence to `<canvas>`). Native seeking is janky (esp. Safari/iOS), so production sites re-encode to all-intra/GOP-1 or use frame sequences. Codrops tip: use `gsap.set`/quickSetter inside scrub callbacks, not `gsap.to`.
- **Pinned sections:** `pin:true` + scrubbed timeline; text and cards swap on progress.
- **Masked reveals:** `overflow:hidden` line wrappers (SplitText `mask`) and `clip-path: inset()` tweens.
- **Text splits:** SplitText lines/words/chars with stagger; autoSplit to survive font load/resizes.
- **Marquee + parallax:** CSS keyframe marquee (optionally velocity-modulated), `yPercent` parallax with `scrub:true`.

## 11. Risks / open items

- Firefox + WebKit CSP behaviour for GSAP's `cssText` writes is untested (Chromium passes). Add cross-browser Playwright check before shipping.
- GSAP license is "free, not open source": record in `docs/DECISIONS.md`; Webflow could change terms later (current license text dated 2025-04-30; no 2026 change found).
- Pin + Lenis on iOS Safari: test `ignoreMobileResize`, `anticipatePin`, and avoid `normalizeScroll` unless jank is observed.
- Mixed ownership of `.reveal` nodes (IO vs GSAP): enforce with `[data-fx]` exclusion.
- Not verified: actual gains from Motion `scroll()` ScrollTimeline path (not needed for this plan).

## Sources

- https://webflow.com/blog/gsap-becomes-free ; https://github.com/greensock/GSAP (README, license) ; https://gsap.com/standard-license
- https://gsap.com/docs/v3/Plugins/SplitText/ (v3.15 options) ; https://gsap.com/llms-full.txt
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/style-src-attr
- https://github.com/darkroomengineering/lenis (README, GSAP section) ; `gh search code "lenis.on('scroll', ScrollTrigger.update)"` hits: midudev/mcp-higgsfield-landing, AlexKim71/ford-gt, xiaoluoboding/stunning-ui
- https://tympanus.net/codrops/2026/06/10/building-horeca-advanced-motion-design-in-webflow-without-the-performance-trade-offs/
- Local measurements: npm registry (`npm view`), esbuild+gzip bundle sizes, Chromium CSP test (scratchpad, not in repo).
