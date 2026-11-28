import { describe, expect, it } from 'vitest';
import { deskMonitorCss } from '../../src/pages/desk-monitor.css';
import { CHIBI, DESK_MONITOR } from '../../src/content/desk-monitor';

describe('deskMonitorCss', () => {
  const css = deskMonitorCss();

  it('exposes the glass bounding box as percentages of the v3 plate', () => {
    expect(css).toContain('--dm-x:36.121%');
    expect(css).toContain('--dm-y:47.681%');
    expect(css).toContain('--dm-w:24.688%');
    expect(css).toContain(`--dm-ar:${DESK_MONITOR.width} / ${DESK_MONITOR.height}`);
  });

  it('exposes the plate ratio and its inverse for the cover crop', () => {
    expect(css).toContain('--dm-k:1.777778');
    expect(css).toContain('--dm-ki:0.5625');
  });

  it('emits a four-point polygon relative to the box', () => {
    const m = /--dm-quad:polygon\(([^)]*)\)/.exec(css);
    expect(m?.[1]?.split(',')).toHaveLength(4);
  });

  it('places the chibi with its feet on the desk and its box at the art aspect', () => {
    expect(css).toContain(`--chibi-h:${+(CHIBI.place.height * 100).toFixed(3)}%`);
    expect(css).toContain(`--chibi-bottom:${+((1 - CHIBI.place.foot) * 100).toFixed(3)}%`);
    const w = Number(/--chibi-w:([\d.]+)%/.exec(css)?.[1]) / 100;
    const ratio = (w * DESK_MONITOR.width) / (CHIBI.place.height * DESK_MONITOR.height);
    expect(ratio).toBeCloseTo(CHIBI.width / CHIBI.height, 4);
  });

  it('uses no inline-style syntax and stays one rule', () => {
    expect(css.trim().startsWith(':root{')).toBe(true);
    expect(css).not.toContain('<');
    expect(css.trim().split('}').filter(Boolean)).toHaveLength(1);
  });
});
