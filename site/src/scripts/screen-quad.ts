// Projecting a flat element onto the monitor in the desk plate: a 2D homography written as a CSS matrix3d, plus the
// cover-fit of the plate in its box. Pure maths, no DOM, so it is tested directly.

export type Point = readonly [number, number];
/** Corners in order: top left, top right, bottom right, bottom left. */
export type Quad = readonly [Point, Point, Point, Point];
/** Row-major 3×3 homography [a, b, c, d, e, f, g, h] with the last entry fixed at 1. */
export type Homography = readonly [number, number, number, number, number, number, number, number];

/**
 * The homography taking a w×h element (origin top left) onto the quad (Heckbert's square-to-quad, scaled to w×h).
 * Applied with transform-origin 0 0, the element's four corners land exactly on the quad's corners.
 */
export function homography(w: number, h: number, q: Quad): Homography {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2,
    dx2 = x3 - x2,
    dx3 = x0 - x1 + x2 - x3,
    dy1 = y1 - y2,
    dy2 = y3 - y2,
    dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = den === 0 ? 0 : (dx3 * dy2 - dx2 * dy3) / den,
    hh = den === 0 ? 0 : (dx1 * dy3 - dx3 * dy1) / den;
  // unit square → quad
  const a = x1 - x0 + g * x1,
    b = x3 - x0 + hh * x3,
    d = y1 - y0 + g * y1,
    e = y3 - y0 + hh * y3;
  // w×h → unit square folded in
  return [a / w, b / h, x0, d / w, e / h, y0, g / w, hh / h];
}

/** Where a point of the element lands. */
export function project(m: Homography, x: number, y: number): [number, number] {
  const [a, b, c, d, e, f, g, h] = m;
  const z = g * x + h * y + 1;
  return [(a * x + b * y + c) / z, (d * x + e * y + f) / z];
}

const n = (v: number): string => String(Math.round(v * 1e9) / 1e9 + 0); // + 0 turns -0 into 0

/** The homography as a CSS matrix3d (column-major). */
export function matrix3d(m: Homography): string {
  const [a, b, c, d, e, f, g, h] = m;
  return `matrix3d(${[a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1].map(n).join(',')})`;
}

export interface Fit {
  scale: number;
  x: number;
  y: number;
}

/**
 * Scale and offset that make a frame cover a w×h box, with the focus point as close to the box centre as the frame's
 * edges allow (the frame never shows its own edge).
 */
export function sceneFit(w: number, h: number, focus: { x: number; y: number }, frame: { w: number; h: number }): Fit {
  const scale = Math.max(w / frame.w, h / frame.h);
  const fit = (box: number, size: number, at: number) =>
    Math.min(0, Math.max(box - size * scale, box / 2 - at * scale));
  return { scale, x: fit(w, frame.w, focus.x), y: fit(h, frame.h, focus.y) };
}

/** Width of the quad on screen at a scale. */
export const quadWidth = (q: Quad, scale: number): number =>
  (Math.max(...q.map((p) => p[0])) - Math.min(...q.map((p) => p[0]))) * scale;

/** Average of the four corners. */
export const centroid = (q: Quad): [number, number] => [
  q.reduce((s, p) => s + p[0], 0) / 4,
  q.reduce((s, p) => s + p[1], 0) / 4,
];
