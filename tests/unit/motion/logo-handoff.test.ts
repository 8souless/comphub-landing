import { describe, expect, it, vi } from 'vitest';
import {
  HANDOFF_LAND_AT,
  HERO_DRIFT,
  boxTransform,
  easeHandoff,
  handoffProgress,
  handoffTransform,
  ISLAND_OPEN_AT,
  islandState,
  lerpBox,
  markTransformCss,
  type Box,
} from '../../../src/motion/effects/math';
import { ISLAND_INTRO_MS, logoHandoff } from '../../../src/motion/effects/logo-handoff';
import type { Fx } from '../../../src/motion/effects/types';

const hero: Box = { left: 48, top: 71, width: 120, height: 120 };
const slot: Box = { left: 420, top: 22, width: 32, height: 32 };
const base: Box = { left: 420, top: 22, width: 120, height: 120 };

describe('handoff math', () => {
  it('lerpBox interpolates and clamps', () => {
    expect(lerpBox(hero, slot, 0)).toEqual(hero);
    expect(lerpBox(hero, slot, 1)).toEqual(slot);
    expect(lerpBox(hero, slot, 2)).toEqual(slot);
    expect(lerpBox(hero, slot, 0.5).width).toBe(76);
  });

  it('boxTransform maps a base box onto a target (origin 0 0)', () => {
    expect(boxTransform(base, slot)).toEqual({ x: 0, y: 0, scale: 32 / 120 });
    expect(boxTransform(base, hero)).toEqual({ x: -372, y: 49, scale: 1 });
    expect(boxTransform({ ...base, width: 0 }, slot).scale).toBe(1);
  });

  it('easeHandoff is exact at the ends, symmetric and monotonic', () => {
    expect(easeHandoff(0)).toBe(0);
    expect(easeHandoff(1)).toBe(1);
    expect(easeHandoff(0.5)).toBe(0.5);
    expect(easeHandoff(-1)).toBe(0);
    for (let t = 0; t < 1; t += 0.1) expect(easeHandoff(t + 0.1)).toBeGreaterThanOrEqual(easeHandoff(t));
  });

  it('handoffProgress lands at HANDOFF_LAND_AT and holds', () => {
    expect(handoffProgress(0)).toBe(0);
    expect(handoffProgress(HANDOFF_LAND_AT)).toBe(1);
    expect(handoffProgress(1)).toBe(1);
    expect(handoffProgress(HANDOFF_LAND_AT / 2)).toBeCloseTo(0.5, 10);
    expect(handoffProgress(0.3, 0)).toBe(1);
    expect(HANDOFF_LAND_AT).toBeGreaterThan(0.5);
    expect(HANDOFF_LAND_AT).toBeLessThanOrEqual(1);
  });

  it('handoffTransform starts on the hero rect and lands exactly on the slot', () => {
    expect(handoffTransform(hero, slot, 0, base)).toEqual({ x: -372, y: 49, scale: 1 });
    expect(handoffTransform(hero, slot, 1, base)).toEqual({ x: 0, y: 0, scale: 32 / 120 });
    expect(handoffTransform(hero, slot, HANDOFF_LAND_AT, base)).toEqual({ x: 0, y: 0, scale: 32 / 120 });
    const mid = handoffTransform(hero, slot, HANDOFF_LAND_AT / 2, base);
    expect(mid.scale).toBeGreaterThan(32 / 120);
    expect(mid.scale).toBeLessThan(1);
  });

  it('defaults the base box to the slot rect', () => {
    expect(handoffTransform(hero, slot, 1)).toEqual({ x: 0, y: 0, scale: 1 });
    expect(handoffTransform(hero, slot, 0).scale).toBe(120 / 32);
  });

  it('formats a compact CSS transform', () => {
    expect(markTransformCss({ x: -372.123, y: 49.005, scale: 0.266666 })).toBe(
      'translate3d(-372.12px, 49.01px, 0) scale(0.2667)',
    );
  });
});

describe('islandState', () => {
  it('opens before the mark lands and clamps its input', () => {
    expect(ISLAND_OPEN_AT).toBeLessThan(HANDOFF_LAND_AT);
    expect(ISLAND_OPEN_AT).toBeGreaterThan(0.4);
    expect(islandState(0)).toBe('closed');
    expect(islandState(Number.NaN)).toBe('closed');
    expect(islandState(ISLAND_OPEN_AT)).toBe('open');
    expect(islandState(5)).toBe('open');
    expect(islandState(0.2, 0.1)).toBe('open');
  });
});

describe('HERO_DRIFT', () => {
  it('plate drifts a little (parallax), never enough to show its edges', () => {
    expect(HERO_DRIFT.plateScale).toBeGreaterThan(1);
    expect(HERO_DRIFT.plateScale).toBeLessThanOrEqual(1.15);
    expect(Math.abs(HERO_DRIFT.plateY)).toBeLessThanOrEqual((HERO_DRIFT.plateScale - 1) * 50);
  });

  it('the Operator scales down a bit and drifts', () => {
    expect(HERO_DRIFT.operatorScale).toBeLessThan(1);
    expect(HERO_DRIFT.operatorScale).toBeGreaterThanOrEqual(0.8);
    expect(Math.abs(HERO_DRIFT.operatorX)).toBeGreaterThan(0);
    expect(Math.abs(HERO_DRIFT.operatorY)).toBeGreaterThan(0);
  });

  it('the word grows slightly, tightens and splits to opposite edges', () => {
    expect(HERO_DRIFT.wordScale).toBeGreaterThan(1);
    expect(HERO_DRIFT.wordScale).toBeLessThanOrEqual(1.2);
    expect(HERO_DRIFT.wordTrack).toBeLessThan(1);
    expect(HERO_DRIFT.wordTrack).toBeGreaterThanOrEqual(0.85);
    expect(HERO_DRIFT.wordSplit).toBeGreaterThan(0);
    expect(HERO_DRIFT.copyY).toBeLessThan(0);
  });
});

// ---- the effect, with fake DOM and a fake ScrollTrigger --------------------------------------------------------

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function el(rect: Rect, extra: Record<string, unknown> = {}) {
  return { getBoundingClientRect: () => rect, ...extra };
}

function build(navShift = 0) {
  const header = el({ left: 0, top: 12, width: 1440, height: 52 });
  const pill = el({ left: 400, top: 12 + navShift, width: 640, height: 52 }, { offsetTop: 0, offsetParent: header });
  const attrs = new Map<string, string>();
  const mark = {
    offsetWidth: 120,
    offsetHeight: 120,
    style: { transform: '' },
    setAttribute: (n: string, v: string) => attrs.set(n, v),
    removeAttribute: (n: string) => attrs.delete(n),
  };
  const navAttrs = new Map<string, string>();
  const navClasses = new Set<string>();
  const navEl = {
    setAttribute: (n: string, v: string) => navAttrs.set(n, v),
    removeAttribute: (n: string) => navAttrs.delete(n),
    classList: { add: (c: string) => navClasses.add(c), remove: (c: string) => navClasses.delete(c) },
  };
  const slot = el(
    { left: 420, top: 22 + navShift, width: 32, height: 32 },
    { closest: (s: string) => (s === '.nav' ? navEl : pill) },
  );
  const anchor = el({ left: 48, top: 71 - 300, width: 120, height: 120 });
  const pin = el({ left: 0, top: -300, width: 1440, height: 900 });
  const heroEl = { querySelector: (s: string) => (s === '[data-mark-anchor]' ? anchor : s === '.hero-pin' ? pin : null) };
  const map: Record<string, unknown> = { '[data-mark]': mark, '[data-mark-slot]': slot, '[data-hero]': heroEl };
  const root = { querySelector: (s: string) => map[s] ?? null } as unknown as ParentNode;
  let config: { onRefresh(s: { progress: number }): void; onUpdate(s: { progress: number }): void } | null = null;
  const kill = vi.fn();
  const ScrollTrigger = {
    create: vi.fn((c: typeof config) => {
      config = c;
      return { progress: 0, kill };
    }),
  };
  const fx = { ScrollTrigger } as unknown as Fx;
  return { root, fx, mark, attrs, navAttrs, navClasses, kill, config: () => config };
}

describe('logoHandoff effect', () => {
  it('draws the mark over the hero anchor at the start and lands in the slot', () => {
    const t = build();
    const cleanup = logoHandoff(t.root, t.fx);
    expect(t.mark.style.transform).toBe('translate3d(-372px, 49px, 0) scale(1)');
    expect(t.attrs.has('data-ready')).toBe(true);
    t.config()?.onUpdate({ progress: 1 });
    expect(t.mark.style.transform).toBe('translate3d(0px, 0px, 0) scale(0.2667)');
    if (typeof cleanup === 'function') cleanup();
    expect(t.kill).toHaveBeenCalled();
    expect(t.mark.style.transform).toBe('');
    expect(t.attrs.has('data-ready')).toBe(false);
  });

  it('keeps the nav island closed over the hero and opens it as the mark lands', () => {
    const t = build();
    const cleanup = logoHandoff(t.root, t.fx);
    expect(t.navAttrs.get('data-island')).toBe('closed');
    t.config()?.onUpdate({ progress: ISLAND_OPEN_AT - 0.01 });
    expect(t.navAttrs.get('data-island')).toBe('closed');
    t.config()?.onUpdate({ progress: ISLAND_OPEN_AT });
    expect(t.navAttrs.get('data-island')).toBe('open');
    t.config()?.onUpdate({ progress: 0.1 });
    expect(t.navAttrs.get('data-island')).toBe('closed');
    if (typeof cleanup === 'function') cleanup();
    expect(t.navAttrs.has('data-island')).toBe(false);
  });

  it('plays the island intro once, on the first opening only, and clears it on cleanup', () => {
    vi.useFakeTimers();
    const t = build();
    const cleanup = logoHandoff(t.root, t.fx);
    expect(t.navClasses.has('is-intro')).toBe(false);
    t.config()?.onUpdate({ progress: 1 });
    expect(t.navClasses.has('is-intro')).toBe(true);
    vi.advanceTimersByTime(ISLAND_INTRO_MS);
    expect(t.navClasses.has('is-intro')).toBe(false);
    t.config()?.onUpdate({ progress: 0 });
    t.config()?.onUpdate({ progress: 1 });
    expect(t.navClasses.has('is-intro')).toBe(false);
    if (typeof cleanup === 'function') cleanup();
    vi.useRealTimers();
  });

  it('measures the slot at rest even while the nav is hidden', () => {
    const t = build(-73);
    logoHandoff(t.root, t.fx);
    t.config()?.onRefresh({ progress: 0 });
    expect(t.mark.style.transform).toBe('translate3d(-372px, 49px, 0) scale(1)');
  });

  it('builds nothing without the markup', () => {
    const root = { querySelector: () => null } as unknown as ParentNode;
    const create = vi.fn();
    expect(logoHandoff(root, { ScrollTrigger: { create } } as unknown as Fx)).toBeUndefined();
    expect(create).not.toHaveBeenCalled();
  });
});
