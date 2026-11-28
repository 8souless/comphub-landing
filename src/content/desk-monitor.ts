/** Geometry and copy of the v3 desk scene (TLS partner section).
 * The plate is public/media/v3/desk-{1200,2400}.webp (2400x1350). The monitor glass quad comes from
 * public/media/v3/desk-screen.json and the chibi's visor lenses from public/media/v3/chibi-visor.json, both in image
 * pixels; everything below is derived from those numbers, never hand-tuned per breakpoint. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Quad = readonly [Point, Point, Point, Point];

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface DeskMonitor {
  readonly src: string;
  readonly srcset: string;
  readonly width: number;
  readonly height: number;
  /** Glass corners tl, tr, br, bl as fractions (0-1) of the plate. */
  readonly quad: Quad;
  /** Bounding box of `quad`, fractions of the plate. */
  readonly screen: Box;
}

/** Monitor glass in plate pixels (desk-screen.json). */
const PLATE_W = 2400;
const PLATE_H = 1350;
const SCREEN_PX: readonly [number, number][] = [
  [873.2, 644.1],
  [1450.0, 643.7],
  [1459.4, 952.9],
  [866.9, 960.6],
];

const toFraction = ([x, y]: readonly [number, number]): Point => ({ x: x / PLATE_W, y: y / PLATE_H });

/** Pure: axis-aligned bounding box of a quad. */
export function quadBounds(quad: Quad): Box {
  const xs = quad.map((p) => p.x);
  const ys = quad.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

const QUAD = SCREEN_PX.map(toFraction) as unknown as Quad;

export const DESK_MONITOR: DeskMonitor = {
  src: '/media/v3/desk-1200.webp',
  srcset: '/media/v3/desk-1200.webp 1200w, /media/v3/desk-2400.webp 2400w',
  width: PLATE_W,
  height: PLATE_H,
  quad: QUAD,
  screen: quadBounds(QUAD),
};

/** Visor lens (ellipse) in chibi image pixels. */
export interface Lens {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

export interface ChibiArt {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** Image-left (far) and image-right (near) lens of the one dark visor (chibi-visor.json). */
  readonly lenses: { readonly left: Lens; readonly right: Lens };
  /** Eye pill size per lens (the far eye is narrower: three-quarter pose). */
  readonly eyes: { readonly left: { w: number; h: number }; readonly right: { w: number; h: number } };
  /** Placement on the plate, fractions of the plate: horizontal centre, foot line and figure height. */
  readonly place: { readonly cx: number; readonly foot: number; readonly height: number };
  /** Where the eyes look, in the unit disc (x right, y down): towards the monitor on the chibi's right. */
  readonly gaze: { readonly x: number; readonly y: number };
}

/** The desk chibi v2 (tools/art/raw/v3/chibi-point-s3401.png, keyed by key_v3.py chibi-point): turned to the monitor,
 * arm out, pointing at the screen. Lenses measured on chibi-point-800.webp (443x800), one wide goggle split at the
 * nose bridge. The eyes are happy ^ ^ arcs drawn in SVG, looking at the screen. */
export const CHIBI: ChibiArt = {
  src: '/media/v3/chibi-point-800.webp',
  width: 443,
  height: 800,
  lenses: {
    left: { cx: 152, cy: 214, rx: 38, ry: 24 },
    right: { cx: 252, cy: 214, rx: 40, ry: 24 },
  },
  eyes: { left: { w: 30, h: 26 }, right: { w: 32, h: 27 } },
  // Feet on the desk just left of the keyboard mat; the pointing hand reaches towards the monitor's left edge.
  place: { cx: 0.3, foot: 0.862, height: 0.35 },
  gaze: { x: 0.8, y: -0.2 },
};

/** Share of a lens half-size an eye may travel off centre, and the gap it keeps from the rim (image px). */
const EYE_TRAVEL_SHARE = 0.45;
const EYE_TRAVEL_PAD = 3;

/** Pure: an eye's offset from its lens centre for a gaze in the unit disc, always inside the lens (image px). */
export function eyeGazeOffset(lens: Lens, eye: { w: number; h: number }, gaze: { x: number; y: number }): Point {
  const tx = Math.max(0, Math.min(lens.rx - eye.w / 2 - EYE_TRAVEL_PAD, lens.rx * EYE_TRAVEL_SHARE));
  const ty = Math.max(0, Math.min(lens.ry - eye.h / 2 - EYE_TRAVEL_PAD, lens.ry * EYE_TRAVEL_SHARE));
  const gx = Number.isFinite(gaze.x) ? gaze.x : 0;
  const gy = Number.isFinite(gaze.y) ? gaze.y : 0;
  const len = Math.hypot(gx, gy);
  const k = len > 1 ? 1 / len : 1;
  return { x: gx * k * tx, y: gy * k * ty };
}

/** The Last Safe mark as a frosted vinyl decal on the right window pane, above the PC (fractions of the plate). */
export const DESK_DECAL = { cx: 0.7, cy: 0.3, height: 0.28 } as const;

export const PAST_BROADCASTS_URL = 'https://www.twitch.tv/thelastsafe/videos';

/** Section copy (sentence case; one lime word in the heading). */
export const DESK_COPY = {
  metaIndex: '04',
  metaLabel: 'The desk',
  metaAside: 'Partner · The Last Safe',
  titleStart: 'The desk is always',
  titleAccent: 'on',
  lead: 'The Last Safe hosts every CompHub tournament and streams it live on Twitch. Between events, the monitor plays their latest broadcast.',
  watch: 'Watch on Twitch',
  creditLabel: 'Partner:',
  creditName: 'The Last Safe',
  plateAlt: 'A desk by a window over a harbour city, with a monitor and a glass-case gaming PC.',
  screen: {
    latest: 'Latest broadcast',
    thumbAlt: 'Latest The Last Safe broadcast on Twitch',
    past: 'Past broadcasts on Twitch',
    pastLabel: 'Past broadcasts on Twitch: The Last Safe channel (opens in a new tab)',
    loading: 'Loading the latest broadcast',
  },
} as const;
