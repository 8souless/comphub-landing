import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/scripts/config';
import { centroid, homography, matrix3d, project, quadWidth, sceneFit, type Quad } from '../src/scripts/screen-quad';

const QUAD: Quad = [
  [128, 165],
  [716, 206],
  [716, 464],
  [129, 486],
];

describe('homography', () => {
  it('maps the corners of a w×h surface onto the four corners of the quad', () => {
    // Arrange
    const h = homography(1024, 480, QUAD);
    // Act
    const corners = [project(h, 0, 0), project(h, 1024, 0), project(h, 1024, 480), project(h, 0, 480)];
    // Assert
    corners.forEach((p, i) => {
      expect(p[0]).toBeCloseTo(QUAD[i]![0], 6);
      expect(p[1]).toBeCloseTo(QUAD[i]![1], 6);
    });
  });

  it('is a plain scale and move for a rectangle', () => {
    const h = homography(100, 50, [
      [10, 20],
      [210, 20],
      [210, 120],
      [10, 120],
    ]);
    expect(project(h, 50, 25)).toEqual([110, 70]);
  });

  it('puts the surface centre at the perspective centre, not the corner average', () => {
    const h = homography(1024, 480, QUAD);
    const [cx] = project(h, 512, 240);
    expect(cx).toBeGreaterThan(centroid(QUAD)[0]); // the far (right) half is foreshortened, so its middle sits right
  });
});

describe('matrix3d', () => {
  it('writes the homography column-major for CSS, with the origin at the top left', () => {
    const css = matrix3d(
      homography(100, 50, [
        [0, 0],
        [100, 0],
        [100, 50],
        [0, 50],
      ]),
    );
    expect(css).toBe('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)');
  });
});

describe('sceneFit', () => {
  const FRAME = { w: 1280, h: 720 };

  it('covers the box and centres the focus point when there is room to', () => {
    const f = sceneFit(390, 453, { x: 422, y: 330 }, FRAME);
    expect(f.scale).toBeCloseTo(453 / 720);
    expect(f.x).toBeCloseTo(195 - 422 * f.scale);
  });

  it('never shows past the frame edges', () => {
    const f = sceneFit(1440, 810, { x: 100, y: 100 }, FRAME);
    expect(f.x).toBe(0);
    expect(f.y).toBe(0);
    const g = sceneFit(390, 453, { x: 1270, y: 330 }, FRAME);
    expect(g.x).toBeCloseTo(390 - 1280 * g.scale);
  });
});

describe('quad helpers', () => {
  it('measures the on-screen width and the corner average', () => {
    expect(quadWidth(QUAD, 2)).toBe(1176);
    expect(centroid(QUAD)).toEqual([422.25, 330.25]);
  });

  it('the configured monitor quad sits inside the frame', () => {
    for (const [x, y] of CONFIG.monitor.quad) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1280);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(720);
    }
  });
});
