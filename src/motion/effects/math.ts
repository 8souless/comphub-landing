/** Pure helpers for the scroll effects (unit tested; no DOM, no GSAP). */

export const REVEAL_OFFSET_PX = 40;
export const REVEAL_SECONDS = 0.9;
/** Artifact entrance: a clip that opens from slightly inset with rounded corners to the full box. */
export const REVEAL_CLIP_FROM = 'inset(6% 4% 0% 4% round 24px)';
/** Section flow: where a section counts as arrived, and the plate drift inside its frame (percent, scale). */
export const FLOW = {
  enterAt: 'top 78%',
  platePercent: 5,
  plateScale: 1.14,
  /** Scrubbed entrance: content starts this far down and this faint as the tile's top enters, settles by riseEnd. */
  riseY: 90,
  riseOpacity: 0.2,
  riseEnd: 'top 40%',
  /** Scrubbed hand-off: from leaveStart (tile bottom on the viewport) the content lifts a little faster than the page
   * as it scrolls out. Movement only: dimming content that is still on screen reads as disabled. */
  liftY: 40,
  leaveStart: 'bottom 30%',
} as const;
export const LINE_REVEAL_SECONDS = 0.6;
export const LINE_STAGGER_SECONDS = 0.08;
export const PARALLAX_PERCENT = 3;
export const PARALLAX_SCALE = 1.08;
/** Desk camera push: scene scale at the start and end of the section's pass, and its vertical drift (share of the
 * plate parallax range). Small enough that the chibi and the PC case stay inside the frame at the end. */
export const DESK_CAMERA = { from: 1, to: 1.1, drift: 0.5 } as const;
export const DESKTOP_QUERY = '(min-width: 769px)';
export const MOTION_OK_QUERY = '(prefers-reduced-motion: no-preference)';

/** Clamp scroll progress to 0..1; non-finite input counts as 0. */
export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Value written to the `--rail-p` custom property (3 decimals, no exponent). */
export function railFillValue(progress: number): string {
  return clampProgress(progress).toFixed(3);
}

/** Vertical travel for the single parallax image: symmetrical around rest, [-p, +p] percent. */
export function parallaxRange(percent: number = PARALLAX_PERCENT): { from: number; to: number } {
  const p = Math.abs(percent);
  return { from: -p, to: p };
}

/**
 * Hero scroll drift targets over the hero's scroll distance (scale factors, percent of own box, px).
 * Plate parallax, the Operator shrinking and drifting right/down, the COMPHUB word growing while its halves travel
 * to opposite edges and its tracking tightens (textLength factor), the copy lifting away.
 */
export const HERO_DRIFT = {
  plateScale: 1.1,
  plateY: -4,
  operatorScale: 0.86,
  operatorX: 6,
  operatorY: 6,
  wordScale: 1.1,
  wordSplit: 22,
  wordTrack: 0.92,
  copyY: -48,
} as const;

/** A viewport box (CSS px). */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** translate(x, y) scale(scale) with transform-origin 0 0. */
export interface MarkTransform {
  x: number;
  y: number;
  scale: number;
}

/** Share of the hero run after which the mark has landed in the nav slot (it then rides the nav). */
export const HANDOFF_LAND_AT = 0.85;

/** Share of the hero run at which the nav island opens: a little before the mark lands, so the glass is there to
 * receive it (the island's clip-path opening takes about 0.7s). */
export const ISLAND_OPEN_AT = 0.7;

/** Pure: the nav island state for a hero-run progress. */
export function islandState(progress: number, openAt: number = ISLAND_OPEN_AT): 'open' | 'closed' {
  return clampProgress(progress) >= openAt ? 'open' : 'closed';
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Box between `from` (t=0) and `to` (t=1); t is clamped. */
export function lerpBox(from: Box, to: Box, t: number): Box {
  const k = clampProgress(t);
  return {
    left: lerp(from.left, to.left, k),
    top: lerp(from.top, to.top, k),
    width: lerp(from.width, to.width, k),
    height: lerp(from.height, to.height, k),
  };
}

/** Transform (origin 0 0) that draws an element whose untransformed box is `base` exactly over `target`. */
export function boxTransform(base: Box, target: Box): MarkTransform {
  const scale = base.width > 0 ? target.width / base.width : 1;
  return { x: target.left - base.left, y: target.top - base.top, scale };
}

/** Smoothstep: eases out of the hero and into the slot, still exact at 0 and 1. */
export function easeHandoff(t: number): number {
  const k = clampProgress(t);
  return k * k * (3 - 2 * k);
}

/** Hero-run progress (0..1) to handoff progress: lands at HANDOFF_LAND_AT, then holds at 1. */
export function handoffProgress(progress: number, landAt: number = HANDOFF_LAND_AT): number {
  return landAt > 0 ? clampProgress(clampProgress(progress) / landAt) : 1;
}

/**
 * The mark's transform at hero-run `progress`: from the hero rect to the nav slot rect, relative to the mark's own
 * untransformed box (`base`, defaults to the slot rect). Lands exactly on `to` at the end.
 */
export function handoffTransform(from: Box, to: Box, progress: number, base: Box = to): MarkTransform {
  const t = easeHandoff(handoffProgress(progress));
  return boxTransform(base, lerpBox(from, to, t));
}

/** CSS transform string for a MarkTransform (rounded to keep the style attribute short and stable). */
export function markTransformCss({ x, y, scale }: MarkTransform): string {
  const r = (v: number, d: number): number => Math.round(v * 10 ** d) / 10 ** d;
  return `translate3d(${r(x, 2)}px, ${r(y, 2)}px, 0) scale(${r(scale, 4)})`;
}
