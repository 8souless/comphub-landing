// M8: hero-scrub and desk-parallax build inside a gsap.context and return its revert, like logo-handoff.
import { describe, expect, it, vi } from 'vitest';
import { deskParallax } from '../../../src/motion/effects/desk-parallax';
import { heroScrub } from '../../../src/motion/effects/hero-scrub';
import type { Fx } from '../../../src/motion/effects/types';

function fakeFx() {
  const revert = vi.fn();
  const inContext: string[] = [];
  let open = false;
  const record = (name: string) =>
    vi.fn(() => {
      inContext.push(`${name}:${open ? 'in' : 'out'}`);
      return tl;
    });
  const tl = { to: record('to') };
  const gsap = {
    context: vi.fn((fn: () => void) => {
      open = true;
      fn();
      open = false;
      return { revert };
    }),
    timeline: record('timeline'),
    fromTo: record('fromTo'),
  };
  return { fx: { gsap, ScrollTrigger: {}, SplitText: {} } as unknown as Fx, revert, inContext, gsap };
}

const part = { getAttribute: () => '500' };
const hero = { querySelector: () => part, querySelectorAll: () => [part] };
const desk = {};

describe('effect cleanups', () => {
  it('heroScrub builds every tween inside one context and returns its revert', () => {
    const f = fakeFx();
    const root = { querySelector: (s: string) => (s === '[data-hero]' ? hero : null) } as unknown as ParentNode;
    const cleanup = heroScrub(root, f.fx);
    expect(f.gsap.context).toHaveBeenCalledTimes(1);
    expect(f.inContext.length).toBeGreaterThan(1);
    expect(f.inContext.every((c) => c.endsWith(':in'))).toBe(true);
    expect(typeof cleanup).toBe('function');
    (cleanup as () => void)();
    expect(f.revert).toHaveBeenCalledTimes(1);
  });

  it('deskParallax builds its three depths inside one context and returns its revert', () => {
    const f = fakeFx();
    const scene = { closest: () => desk };
    const root = {
      querySelector: (s: string) => (s.includes('parallax') ? scene : s.includes('data-desk') ? {} : null),
    } as unknown as ParentNode;
    const cleanup = deskParallax(root, f.fx);
    expect(f.inContext).toEqual(['fromTo:in', 'fromTo:in', 'fromTo:in']);
    (cleanup as () => void)();
    expect(f.revert).toHaveBeenCalledTimes(1);
  });

  it('heroScrub skips parts that are missing or have no textLength', () => {
    const f = fakeFx();
    const bare = { getAttribute: () => null };
    const sparse = { querySelector: (s: string) => (s.includes('word-') ? bare : null), querySelectorAll: () => [] };
    const root = { querySelector: (s: string) => (s === '[data-hero]' ? sparse : null) } as unknown as ParentNode;
    const cleanup = heroScrub(root, f.fx);
    expect(f.inContext).toEqual(['timeline:in']); // a timeline, but no tweens
    (cleanup as () => void)();
    expect(f.revert).toHaveBeenCalledTimes(1);
  });

  it('deskParallax without the logo and copy depths still drives the scene', () => {
    const f = fakeFx();
    const scene = { closest: () => desk };
    const root = { querySelector: (s: string) => (s.includes('parallax') ? scene : null) } as unknown as ParentNode;
    deskParallax(root, f.fx);
    expect(f.inContext).toEqual(['fromTo:in']);
  });

  it('both build nothing and return no cleanup without their markup', () => {
    const f = fakeFx();
    const empty = { querySelector: () => null } as unknown as ParentNode;
    expect(heroScrub(empty, f.fx)).toBeUndefined();
    expect(deskParallax(empty, f.fx)).toBeUndefined();
    expect(f.gsap.context).not.toHaveBeenCalled();
  });
});
