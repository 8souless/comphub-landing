// The film: one pre-rendered video scrubbed by scroll, with text layers, the CH split and the brand riding on top.
import { CONFIG } from './config';
import { $, $$, clamp, ease } from './dom';

// Scroll (in vh) → film time (in seconds). Flat runs are holds for reading.
// Round 3: about half the old scroll (film ends at 595 vh, laptop holds 100 vh). Layer data-in/out in the markup follow this map.
export const KP: readonly (readonly [number, number])[] = [
  [0, 0],
  [60, 0.9],
  [110, 3.6],
  [150, 3.6],
  [190, 8.6],
  [230, 13.6],
  [270, 18.27],
  [310, 20.7],
  [350, 25.7],
  [390, 30.6],
  [430, 31.9],
  [470, 34.33],
  [510, 39.33],
  [550, 44.33],
  [595, CONFIG.duration],
  [695, CONFIG.duration],
];
const TOTAL_VH = KP[KP.length - 1]![0];
const FADE = 16; // vh of fade at each end of a layer's range
const SMOOTHING = 0.18; // fraction of the gap to the target time covered per frame
const SEEK_EPSILON = 1 / 90; // s
const LIVE_RANGE = [575, 790] as const; // vh range in which the laptop screen is placed and filled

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
  /** Called every frame while the scroll is in the laptop range. */
  onLiveRange: () => void;
}

export function startFilm(hooks: FilmHooks): void {
  const video = $<HTMLVideoElement>('#film');
  $('#track').style.height = `${TOTAL_VH + 100}vh`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ready = false;

  const loadFilm = async () => {
    const bar = $('#loader i'),
      pct = $('#pct');
    try {
      const res = await fetch(CONFIG.film);
      if (!res.body) throw new Error('No response body');
      const len = +(res.headers.get('content-length') || 0);
      const reader = res.body.getReader();
      const parts: Uint8Array<ArrayBuffer>[] = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        got += value.length;
        if (len) {
          const p = Math.round((got / len) * 100);
          bar.style.width = p + '%';
          pct.textContent = p + '%';
        }
      }
      video.src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
    } catch {
      video.src = CONFIG.film; // streaming download failed: let the browser load it directly
    }
    await new Promise<void>((r) =>
      video.readyState >= 1 ? r() : video.addEventListener('loadedmetadata', () => r(), { once: true }),
    );
    ready = true;
    $('#loader').classList.add('done');
  };
  void loadFilm();

  const vhNow = () => (scrollY / innerHeight) * 100;
  const layers = $$('.layer').map((node) => ({ node, a: +(node.dataset.in ?? 0), b: +(node.dataset.out ?? 0) }));

  // ---- Brand: hero centre → dock in the island --------------------------------
  const brand = $('#brand'),
    slot = $('#dockSlot'),
    dock = $('#dock');
  const placeBrand = (vh: number) => {
    const natW = brand.offsetWidth,
      natH = brand.offsetHeight;
    const heroW = Math.min(innerWidth * 0.78, 900),
      heroScale = heroW / natW;
    const hx = (innerWidth - heroW) / 2,
      hy = innerHeight * 0.5 - natH * heroScale * 0.62;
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

    if (ready && video.duration) {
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
    if (vh > LIVE_RANGE[0] && vh < LIVE_RANGE[1]) hooks.onLiveRange();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
