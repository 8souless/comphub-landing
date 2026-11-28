/**
 * Maps the DOM screen overlay exactly onto the monitor glass of the desk plate.
 * Pure math (unit tested): a 4-corner homography from the overlay's own rect to the glass quad, written as a CSS
 * matrix3d. The binding recomputes it from the scene's rendered layout box whenever that box resizes.
 */
import { DESK_MONITOR, type DeskMonitor, type Point, type Quad } from '../content/desk-monitor';

/** Row-major 3x3 homography [a, b, c, d, e, f, g, h, 1]: x' = (a x + b y + c) / (g x + h y + 1). */
export type Homography = readonly [number, number, number, number, number, number, number, number, number];

const EPS = 1e-12;

/** Pure: the projective map of the unit square (0,0) (1,0) (1,1) (0,1) onto quad tl, tr, br, bl (Heckbert). */
export function squareToQuad(q: Quad): Homography {
  const [p0, p1, p2, p3] = q;
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  if (Math.abs(sx) < EPS && Math.abs(sy) < EPS) {
    return [p1.x - p0.x, p3.x - p0.x, p0.x, p1.y - p0.y, p3.y - p0.y, p0.y, 0, 0, 1];
  }
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < EPS) throw new RangeError('degenerate quad');
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return [
    p1.x - p0.x + g * p1.x,
    p3.x - p0.x + h * p3.x,
    p0.x,
    p1.y - p0.y + g * p1.y,
    p3.y - p0.y + h * p3.y,
    p0.y,
    g,
    h,
    1,
  ];
}

/** Pure: the homography taking the rect (0,0)-(w,h) onto `q`. */
export function rectToQuad(w: number, h: number, q: Quad): Homography {
  if (!(w > 0) || !(h > 0)) throw new RangeError('rect must have a positive size');
  const [a, b, c, d, e, f, g, hh] = squareToQuad(q);
  return [a / w, b / h, c, d / w, e / h, f, g / w, hh / h, 1];
}

/** Pure: apply a homography to a point (with the perspective divide). */
export function applyHomography(m: Homography, p: Point): Point {
  const [a, b, c, d, e, f, g, h] = m;
  const w = g * p.x + h * p.y + 1;
  return { x: (a * p.x + b * p.y + c) / w, y: (d * p.x + e * p.y + f) / w };
}

const fmt = (n: number): string => `${+n.toPrecision(10)}`;

/** Pure: CSS matrix3d (column-major 4x4) for a 2D homography; use with transform-origin 0 0. */
export function matrix3dCss(m: Homography): string {
  const [a, b, c, d, e, f, g, h] = m;
  const cols = [a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1];
  return `matrix3d(${cols.map(fmt).join(', ')})`;
}

export interface ScreenLayout {
  /** Overlay box (the glass bounding box) in scene px. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Overlay transform mapping its own rect onto the glass. */
  transform: string;
}

/** Pure: overlay box + matrix3d for a scene (plate) rendered at sceneW x sceneH layout px. */
export function screenLayout(sceneW: number, sceneH: number, monitor: DeskMonitor = DESK_MONITOR): ScreenLayout {
  const s = monitor.screen;
  const left = s.x * sceneW;
  const top = s.y * sceneH;
  const width = s.w * sceneW;
  const height = s.h * sceneH;
  const local = monitor.quad.map((p) => ({ x: p.x * sceneW - left, y: p.y * sceneH - top })) as unknown as Quad;
  return { left, top, width, height, transform: matrix3dCss(rectToQuad(width, height, local)) };
}

const px = (n: number): string => `${+n.toFixed(3)}px`;

/** Write a layout through the CSSOM (allowed under the CSP, unlike style attributes in markup). */
function applyLayout(screen: HTMLElement, l: ScreenLayout): void {
  screen.style.setProperty('left', px(l.left));
  screen.style.setProperty('top', px(l.top));
  screen.style.setProperty('width', px(l.width));
  screen.style.setProperty('height', px(l.height));
  screen.style.setProperty('transform', l.transform);
  screen.setAttribute('data-mapped', '');
}

/** Keep `screen` on the glass of `scene` (layout box, so parallax transforms on the scene do not skew it). */
export function bindDeskScreen(scene: HTMLElement, screen: HTMLElement, monitor: DeskMonitor = DESK_MONITOR): () => void {
  const update = (): void => {
    const w = scene.offsetWidth;
    const h = scene.offsetHeight;
    if (!(w > 0 && h > 0)) return;
    try {
      applyLayout(screen, screenLayout(w, h, monitor));
    } catch (e) {
      // A degenerate quad (collapsed layout mid-resize) keeps the last good mapping; anything else is a real bug.
      if (!(e instanceof RangeError)) throw e;
    }
  };
  update();
  if (typeof ResizeObserver === 'undefined') {
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }
  const ro = new ResizeObserver(update);
  ro.observe(scene);
  return () => ro.disconnect();
}
