# Contracts

Each module owns one file and depends only on the signatures below. Inputs are frozen; nothing mutates config. Agents working in parallel coordinate through this file only.

## Tree
- `src/pages/index.astro`: the DOM in SPEC 4 order; reads `content.ts` and the manifest.
- `src/pages/api/live.ts`: GET handler. `src/lib/live.ts` and `live-types.ts`: server logic.
- `src/motion/`: `timeline-config.ts`, `easings.ts`, `scroll-input.ts`, `transitions.ts`, `camera.ts`, `mounds-clean.ts`, `boot.ts` (the only module with side effects).
- `src/content/content.ts`
- `src/styles/`: `tokens.css`, `stage.css`, `responsive.css`
- `public/assets/`: `assets.manifest.json`, `hero-plate.webp`, `section2-plate.webp`, `mounds.png`, `cards.webp`, `camera.mp4`, `_placeholder/*`
- `public/fonts/`: `archivo-var.woff2`, `geist-*.woff2`, `geist-mono.woff2`
- `tests/unit/*.test.ts`, `tests/e2e/*.spec.ts`

## Shared DOM vocabulary (CSS and motion engine)
| Hook | Meaning |
|---|---|
| `main.stage` | root; classes `pre` (before intro), `cam-on` (canvas visible), `is-s2` (section 2 resting state), `rm` (reduced motion) |
| `.plate-h1`, `.plate-s2`, `canvas.cam`, `.shade`, `.fg` | scene layers |
| `.word > span > i[data-letter="0..6"]` | big word letters; C,O,M,P are `data-part="comp"` (white), H,U,B are `data-part="hub"` (cyan); `aria-hidden` |
| `.mounds.mound-l`, `.mounds.mound-r` | mounds |
| `[data-mask]` | overflow-hidden parent; its child `[data-slide]` is the moving block |
| `[data-m="..."]` | motion targets: `nav-link`, `menu`, `h1-title`, `h1-body`, `video`, `play`, `glyphs`, `cap` (with `data-i`), `s2-title`, `s2-para`, `s2-arrow`, `card` (with `data-i`) |
| `[data-live]` | `aria-live="polite"` status region |

## timeline-config.ts (pure data)
```ts
export type EasingName = 'QOUT' | 'COUT' | 'CIN' | 'linear';
export type Dyn = 'letterDrop' | 'vh';
export interface Track {
  target: string;
  keyframes: Keyframe[] | { curve: 'glide' | 'glideBack'; dyn: 'vh' };
  delay: number; duration: number; easing: EasingName;
  dynTo?: Dyn; // 'letterDrop' => translateY(D), SPEC 8
}
export const LETTER_STAGGER: readonly number[]; // [0,100,270,240,200,370,300]
export const INTRO: readonly Track[];     // SPEC 7
export const HERO_OUT: readonly Track[];  // SPEC 8; letters i*65
export const S2_IN: readonly Track[];     // base 180 + lags 0/100/100/0/150/300
export const S2_OUT: readonly Track[];    // lags 100/0/0/300/150/0, no base
export const REPLAY: readonly Track[];    // INTRO minus nav/menu/glyphs/zoom, +800
export const CAMERA = { fwd: { delay: 550, duration: 1700 }, back: { delay: 200, duration: 1700 } } as const;
export const LOCK_MS = { intro: 1450, forward: 2300, back: 2300 } as const;
export const INTRO_FAILSAFE_MS = 2500;
```
7th stagger value: 300 ms (reveal order 1,2,5,4,3,7,6; last letter ends 630+370+450 = 1450 ms). A unit test asserts the array, its order and its maximum.

## easings.ts
```ts
export const EASE: Record<EasingName, string>;
export const easeOutCubic: (x: number) => number;   // 1-(1-x)^3
export function glideOffset(t: number): number;     // f(t) SPEC 8, t in seconds, f(1.8)=0
export function glideKeyframes(vh: number, back?: boolean): Keyframe[]; // 55 frames
```

## scroll-input.ts
```ts
export type Dir = 'up' | 'down';
export interface ScrollInput { lock(ms?: number): void; unlock(): void; isLocked(): boolean; destroy(): void; }
export function createScrollInput(target: EventTarget, onDir: (d: Dir) => void): ScrollInput;
```
Emits on wheel |dY| > 4, swipe > 30 px, or the SPEC 8 keys. preventDefault on wheel and touchmove (non-passive). Drops input while locked.

## transitions.ts
```ts
export interface Ctx { root: HTMLElement; camera: CameraApi; reducedMotion: boolean; }
export function settle(root: HTMLElement): void;   // commitStyles() then cancel() on every running animation
export function runIntro(cfg: readonly Track[], ctx: Ctx): Promise<void>;
export function runForward(ctx: Ctx): Promise<void>; // HERO_OUT + S2_IN + camera; adds is-s2 at 2300
export function runBack(ctx: Ctx): Promise<void>;    // removes is-s2 now; S2_OUT + REPLAY + camera back
export function resolveTrack(t: Track, root: HTMLElement): Keyframe[];
```
Every run calls `settle` first; all animations use `fill: 'both'`. With reduced motion, runs only toggle classes.

## camera.ts
```ts
export interface CameraApi {
  initFrameCache(src: string, startDelayMs?: number): Promise<void>; // default 1200
  isReady(): boolean;            // more than 20 frames cached
  frameCount(): number;
  drawFrame(p: number): void;    // round(p*(n-1)); nearest decoded frame at or behind
  runCamera(forward: boolean, delay: number, duration: number): Promise<void>;
}
export function createCamera(canvas: HTMLCanvasElement, stage: HTMLElement, plateS2: HTMLElement): CameraApi;
```
mp4box demux, WebCodecs decode, 1280x720 canvas, JPEG blobs at .86. Fallback: hidden muted video with `requestVideoFrameCallback`; then crossfade of the section 2 plate. Prefetch 6 ahead, max 4 decodes in flight, evict beyond 24 cached and more than 10 frames from the playhead.

## mounds-clean.ts
```ts
export function cleanPixels(data: Uint8ClampedArray): Uint8ClampedArray; // pure, returns a copy (SPEC 5)
export function cleanMounds(src: string, imgs: HTMLImageElement[]): Promise<void>; // never rejects
```

## content.ts
```ts
export interface Content {
  title: string; tab: string; word: { comp: string; hub: string };
  heroTitle: string; heroBody: string; nav: { label: string; href: string }[];
  captions: { num: string; lines: [string, string] }[]; // 4
  s2: { title: string[]; paragraph: string; cards: { label: string; href: string }[] }; // 3
  live: { liveLabel: string; lastLabel: string; empty: string };
  aria: { home: string; menu: string; play: string };
}
export const CONTENT: Readonly<Content>;
```

## assets.manifest.json
```ts
export type AssetKey = 'heroPlate' | 'section2Plate' | 'mounds' | 'cards' | 'camera';
export interface AssetEntry { path: string; status: 'placeholder' | 'real'; width: number; height: number; alpha?: boolean; }
export type AssetManifest = Record<AssetKey, AssetEntry>;
```
Paths are relative to `/assets/`. Code never hardcodes asset URLs.

## /api/live
```ts
export interface LastVod { id: string; title: string | null; date: string | null; duration: number | null; thumbnail: string | null; }
export interface ChannelStatus { name: string; live: boolean | null; title: string | null; viewers: number | null; lastVod: LastVod | null; }
export interface Tournament { slug: string; name: string; date: string | null; host: string | null;
  status: 'upcoming' | 'live' | 'finished'; winner: string | null; stream: string | null; url: string; }
export interface LiveResponse { channels: ChannelStatus[]; tournaments: { upcoming: Tournament[]; past: Tournament[] }; updatedAt: string; }
export function buildLive(env?: Record<string, string | undefined>): Promise<LiveResponse>; // never throws
export const emptyLive: () => LiveResponse;
export function fetchLive(): Promise<LiveResponse>; // client side; emptyLive() on error
```
Each upstream call times out at 5 s; a failing source gives partial data. The card shows the live embed when a channel or tournament is `live`, and the last VOD otherwise. Env names only: `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `TWITCH_CHANNELS` (default `thelastsafe`). Values are set in Vercel, never in files.
