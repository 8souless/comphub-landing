// The film: one pre-rendered video scrubbed by scroll, with text layers, the CH split and the brand riding on top.
import { CONFIG } from './config';
import { $, $$, clamp, ease } from './dom';
import { chooseEncode, segmentAt, stillPath, type Viewing } from './film-media';
import { primeMaps } from './maps';

// Scroll (in vh) → film time (in seconds). Flat runs are holds for reading.
// Stage-2 cut: the film ends at 595 vh and the monitor shot holds 100 vh. Layer data-in/out in the markup follow this map.
export const KP: readonly (readonly [number, number])[] = [
  [0, 0],
  [60, 2.3], // doors have parted
  [110, 5.0], // rooftop, chibi on the parapet
  [150, 5.0], // hold for the tagline
  [190, 10.03], // chibi hops off, the Operator turns
  [230, 15.03], // office
  [270, 19.7], // Hajin
  [310, 22.53],
  [350, 27.53], // Rebirth Island
  [390, 32.53],
  [430, 34.6],
  [460, 37.43], // Zodiac
  [490, 40.5],
  [510, 43.67], // desk
  [535, 48.67],
  [560, 57.43],
  [580, 62.47], // turn to the monitor
  [595, CONFIG.duration], // front-on monitor
  [695, CONFIG.duration],
];
const TOTAL_VH = KP[KP.length - 1]![0];
const FADE = 16; // vh of fade at each end of a layer's range
const SMOOTHING = 0.18; // fraction of the gap to the target time covered per frame
const SEEK_EPSILON = 1 / 90; // s
const LIVE_RANGE = [575, 790] as const; // vh range in which the in-film screen is placed and filled

/** Film time (s) for a scroll position (vh), linear between key points. */
export function timeAt(vh: number): number {
  for (let i = 1; i < KP.length; i++) {
    const [s0, u0] = KP[i - 1]!,
      [s1, u1] = KP[i]!;
    if (vh <= s1) return u0 + (u1 - u0) * clamp((vh - s0) / (s1 - s0));
  }
  return KP[KP.length - 1]![1];
}

/** Opacity of a layer shown between scroll positions a and b (vh), with eased fades at both ends. */
export function layerAlpha(vh: number, a: number, b: number): number {
  if (vh < a || vh > b) return 0;
  const fin = a === 0 ? 1 : clamp((vh - a) / FADE),
    fout = clamp((b - vh) / FADE);
  return ease(Math.min(fin, fout));
}

export interface FilmHooks {
  /** Called every frame while the scroll is in the screen shot's range (after the layers' visibility is set). */
  onLiveRange: () => void;
}

/** Viewing conditions for picking the encode (navigator.connection is Chromium-only, so every field may be missing). */
function viewing(): Viewing {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return { width: innerWidth, saveData: c?.saveData, effectiveType: c?.effectiveType };
}

export function startFilm(hooks: FilmHooks): void {
  const video = $<HTMLVideoElement>('#film'),
    still = $<HTMLImageElement>('#still'),
    loader = $('#loader'),
    bar = $('#loader i'),
    pct = $('#pct');
  $('#track').style.height = `${TOTAL_VH + 100}vh`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ready = false; // the video can be seeked
  let stills = false; // showing per-segment stills instead of the video (reduced motion, or the video failed)
  let stillIdx = -1;

  const loaderDone = () => loader.classList.add('done');

  /** Stills mode: no video download at all; the still for the segment in view, swapped without a fade. */
  const useStills = () => {
    if (stills) return;
    stills = true;
    ready = false;
    video.removeAttribute('src');
    video.load(); // stop any download in flight
    video.hidden = true;
    still.hidden = false;
    loaderDone();
  };
  const showStill = (t: number) => {
    const i = segmentAt(t, CONFIG.segments);
    if (i === stillIdx) return;
    stillIdx = i;
    still.src = stillPath(CONFIG.segments[i]!.what);
    // warm the neighbours so the next swap is instant
    for (const j of [i - 1, i + 1]) {
      const seg = CONFIG.segments[j];
      if (seg) new Image().src = stillPath(seg.what);
    }
  };

  /** Progressive load: a keyframe-dense, faststart encode seeks as soon as its metadata is in; the poster shows until then. */
  const loadFilm = () => {
    const encode = chooseEncode(viewing());
    video.dataset.encode = encode;
    const showProgress = () => {
      const d = video.duration;
      if (!d || !video.buffered.length) return;
      const p = Math.min(100, Math.round((video.buffered.end(video.buffered.length - 1) / d) * 100));
      bar.style.width = p + '%';
      pct.textContent = p + '%';
      if (p >= 100) loaderDone();
    };
    video.addEventListener('loadedmetadata', () => (ready = true), { once: true });
    video.addEventListener('progress', showProgress);
    video.addEventListener('canplaythrough', loaderDone, { once: true });
    video.addEventListener('error', () => {
      if (stills) return; // clearing src in useStills can fire one more error
      // the small encode failed: try the full one once; anything else: stills, so the page still tells its story
      if (video.dataset.encode === 'mobile') {
        video.dataset.encode = 'desktop';
        video.src = CONFIG.film.desktop;
      } else useStills();
    });
    video.src = CONFIG.film[encode];
  };
  // The film is scroll-driven (the visitor controls every frame), so it plays under reduced motion too; only the
  // scroll smoothing is turned off there. Stills are the fallback when the video fails to load.
  loadFilm();

  const vhNow = () => (scrollY / innerHeight) * 100;
  const layers = $$('.layer').map((node) => ({ node, a: +(node.dataset.in ?? 0), b: +(node.dataset.out ?? 0) }));

  // ---- Brand: hero centre → dock in the island --------------------------------
  const brand = $('#brand'),
    slot = $('#dockSlot'),
    dock = $('#dock');
  const placeBrand = (vh: number) => {
    const natW = brand.offsetWidth,
      natH = brand.offsetHeight;
    // Hero position: in the clear sky above the Operator's helmet (which tops out near 28% of the frame height),
    // so the lockup never covers the figure.
    const heroW = Math.min(innerWidth * 0.56, 640),
      heroScale = heroW / natW;
    const hx = (innerWidth - heroW) / 2,
      hy = innerHeight * 0.16 - (natH * heroScale) / 2;
    const r = slot.getBoundingClientRect(),
      dockScale = Math.min(r.width / natW, r.height / natH);
    const dx = r.left,
      dy = r.top + (r.height - natH * dockScale) / 2;
    const appear = clamp((vh - 68) / 25),
      dockP = ease(clamp((vh - 150) / 40));
    const x = hx + (dx - hx) * dockP,
      y = hy + (dy - hy) * dockP,
      s = heroScale + (dockScale - heroScale) * dockP;
    brand.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    brand.style.opacity = String(appear);
    brand.style.visibility = appear > 0 ? 'visible' : 'hidden';
    brand.style.pointerEvents = dockP > 0.95 ? 'auto' : 'none';
    dock.classList.toggle('on', vh > 165);
  };

  // ---- CH split on the doors (rides the first 120 vh) --------------------------
  const split = $('#split'),
    halfC = $('#split .c'),
    halfH = $('#split .h');
  const placeSplit = (vh: number) => {
    const u = clamp(vh / 60),
      p = ease(u),
      off = p * innerWidth * 0.34;
    halfC.style.transform = `translate(${-off}px, -50%)`;
    halfH.style.transform = `translate(${off}px, -50%)`;
    split.style.opacity = String(vh > 63 ? 0 : 1 - clamp((u - 0.7) / 0.3));
  };

  // ---- Frame loop -------------------------------------------------------------
  let shown = 0;
  const tick = () => {
    const vh = vhNow();
    const target = timeAt(vh);
    shown = reduce ? target : shown + (target - shown) * SMOOTHING;
    if (Math.abs(target - shown) < 0.001) shown = target;

    if (stills) showStill(target);
    else if (ready && video.duration) {
      const t = Math.min(video.duration - 0.02, CONFIG.duration, shown);
      if (!video.seeking && Math.abs(video.currentTime - t) > SEEK_EPSILON) video.currentTime = t;
    }

    for (const L of layers) {
      const a = layerAlpha(vh, L.a, L.b);
      L.node.style.opacity = String(a);
      L.node.style.visibility = a > 0.01 ? 'visible' : 'hidden';
      L.node.style.pointerEvents = a > 0.5 ? '' : 'none';
    }
    placeSplit(vh);
    placeBrand(vh);
    primeMaps(vh);
    if (vh > LIVE_RANGE[0] && vh < LIVE_RANGE[1]) hooks.onLiveRange();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
