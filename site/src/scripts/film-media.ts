// Which film encode to load, and which still stands in for which part of the film.
// Pure functions, no DOM and no imports, so tests and scripts/encode-film.mjs can load this file directly.

export interface FilmSources {
  /** Full-size encode (1280×720). */
  desktop: string;
  /** Small encode for phones and slow or metered connections (854×480). */
  mobile: string;
}

export interface Viewing {
  /** Viewport width in CSS px. */
  width: number;
  /** navigator.connection.saveData */
  saveData?: boolean;
  /** navigator.connection.effectiveType: 'slow-2g' | '2g' | '3g' | '4g' */
  effectiveType?: string;
}

export type Encode = keyof FilmSources;

/** Below this viewport width (CSS px) the small encode is enough. */
export const MOBILE_MAX_WIDTH = 900;
const SLOW_TYPES = new Set(['slow-2g', '2g', '3g']);

/** Picks the encode: the small one on narrow viewports, Data Saver or a slow connection; the full one otherwise. */
export function chooseEncode(v: Viewing): Encode {
  if (v.saveData) return 'mobile';
  if (v.effectiveType && SLOW_TYPES.has(v.effectiveType)) return 'mobile';
  return v.width < MOBILE_MAX_WIDTH ? 'mobile' : 'desktop';
}

export interface Segment {
  at: number;
  what: string;
}

/** Index of the segment playing at film time t (the last one that has started). */
export function segmentAt(t: number, segments: readonly Segment[]): number {
  let idx = 0;
  for (let i = 0; i < segments.length; i++) if (segments[i]!.at <= t) idx = i;
  return idx;
}

/** Public path of the still that stands for a segment (written by scripts/encode-film.mjs). */
export const stillPath = (what: string): string => `/media/stills/seg-${what}.webp`;

/** How far into a segment its still is taken, so a hard cut's first frame is never the one shown. */
export const STILL_LEAD = 0.5;

/**
 * Film time (s) at which the still for segment i is taken: a little after its start, never past the next segment.
 * The last segment uses the final frame: the film holds it at the end, and CONFIG.screen is measured on it.
 */
export function stillTime(i: number, segments: readonly Segment[], duration: number): number {
  const seg = segments[i];
  if (!seg) throw new RangeError(`No segment ${i}`);
  if (i === segments.length - 1) return duration;
  const end = segments[i + 1]!.at;
  return Math.min(seg.at + STILL_LEAD, seg.at + (end - seg.at) / 2);
}
