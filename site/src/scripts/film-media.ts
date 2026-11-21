// Which encode of the hero clip to load. Pure functions, no DOM and no imports, so tests and scripts can load it directly.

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
