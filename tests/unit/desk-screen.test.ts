import { describe, expect, it } from 'vitest';
import {
  applyHomography,
  matrix3dCss,
  rectToQuad,
  screenLayout,
  squareToQuad,
} from '../../src/motion/desk-screen';
import { DESK_MONITOR, quadBounds, type Quad } from '../../src/content/desk-monitor';

const close = (a: number, b: number, eps = 1e-6): void => expect(Math.abs(a - b)).toBeLessThan(eps);

const TRAPEZOID: Quad = [
  { x: 10, y: 20 },
  { x: 210, y: 5 },
  { x: 230, y: 150 },
  { x: 0, y: 160 },
];

describe('squareToQuad / rectToQuad', () => {
  it('maps the unit square corners onto a projective quad', () => {
    const m = squareToQuad(TRAPEZOID);
    const unit = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    unit.forEach((p, i) => {
      const q = applyHomography(m, p);
      close(q.x, TRAPEZOID[i]!.x);
      close(q.y, TRAPEZOID[i]!.y);
    });
  });

  it('is affine (no perspective terms) for a parallelogram', () => {
    const para: Quad = [
      { x: 0, y: 0 },
      { x: 4, y: 1 },
      { x: 5, y: 4 },
      { x: 1, y: 3 },
    ];
    const m = squareToQuad(para);
    expect(m[6]).toBe(0);
    expect(m[7]).toBe(0);
    const c = applyHomography(m, { x: 0.5, y: 0.5 });
    close(c.x, 2.5);
    close(c.y, 2);
  });

  it('maps a w x h rect onto the quad and keeps the centre inside it', () => {
    const m = rectToQuad(320, 180, TRAPEZOID);
    const corners = [
      { x: 0, y: 0 },
      { x: 320, y: 0 },
      { x: 320, y: 180 },
      { x: 0, y: 180 },
    ];
    corners.forEach((p, i) => {
      const q = applyHomography(m, p);
      close(q.x, TRAPEZOID[i]!.x);
      close(q.y, TRAPEZOID[i]!.y);
    });
    const mid = applyHomography(m, { x: 160, y: 90 });
    expect(mid.x).toBeGreaterThan(0);
    expect(mid.x).toBeLessThan(230);
    expect(mid.y).toBeGreaterThan(5);
    expect(mid.y).toBeLessThan(160);
  });

  it('rejects empty rects and degenerate quads', () => {
    expect(() => rectToQuad(0, 10, TRAPEZOID)).toThrow(RangeError);
    const line: Quad = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ];
    expect(() => squareToQuad(line)).toThrow(RangeError);
  });
});

describe('matrix3dCss', () => {
  it('writes the homography column-major with the perspective row in slots 4 and 8', () => {
    const css = matrix3dCss([1, 2, 3, 4, 5, 6, 0.5, 0.25, 1]);
    expect(css).toBe('matrix3d(1, 4, 0, 0.5, 2, 5, 0, 0.25, 0, 0, 1, 0, 3, 6, 0, 1)');
  });
});

describe('screenLayout', () => {
  it('puts the overlay box on the glass bounding box and maps its corners onto the glass quad', () => {
    const w = 1131;
    const h = w * (1350 / 2400);
    const l = screenLayout(w, h);
    const b = DESK_MONITOR.screen;
    close(l.left, b.x * w);
    close(l.top, b.y * h);
    close(l.width, b.w * w);
    close(l.height, b.h * h);
    const local = DESK_MONITOR.quad.map((p) => ({ x: p.x * w - l.left, y: p.y * h - l.top })) as unknown as Quad;
    const m = rectToQuad(l.width, l.height, local);
    const tr = applyHomography(m, { x: l.width, y: 0 });
    close(tr.x + l.left, DESK_MONITOR.quad[1].x * w, 1e-6);
    close(tr.y + l.top, DESK_MONITOR.quad[1].y * h, 1e-6);
    expect(l.transform.startsWith('matrix3d(')).toBe(true);
  });
});

describe('DESK_MONITOR', () => {
  it('derives the glass from desk-screen.json pixels and its bounds from the quad', () => {
    close(DESK_MONITOR.quad[0].x, 873.2 / 2400);
    close(DESK_MONITOR.quad[3].y, 960.6 / 1350);
    expect(DESK_MONITOR.screen).toEqual(quadBounds(DESK_MONITOR.quad));
    close(DESK_MONITOR.screen.x, 866.9 / 2400);
    close(DESK_MONITOR.screen.y + DESK_MONITOR.screen.h, 960.6 / 1350);
  });
});
