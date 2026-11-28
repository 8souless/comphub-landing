import { describe, expect, it, vi } from 'vitest';
import { createActs, createActsController } from '../../../src/motion/scroll-acts';
import type { Fx } from '../../../src/motion/effects/types';

interface Conditions {
  ok: boolean;
  desktop: boolean;
}

function fakeFx(conditions: Conditions) {
  const revert = vi.fn();
  const create = vi.fn();
  const from = vi.fn();
  const fromTo = vi.fn();
  const splitCreate = vi.fn();
  const timelineTo = vi.fn();
  const timeline = vi.fn(() => ({ to: timelineTo.mockReturnThis() }));
  const ctxRevert = vi.fn();
  const context = vi.fn((fn: () => void) => {
    fn();
    return { revert: ctxRevert };
  });
  const gsap = {
    context,
    registerPlugin: vi.fn(),
    ticker: { lagSmoothing: vi.fn() },
    from,
    fromTo,
    timeline,
    matchMedia: () => ({
      add: (_q: unknown, fn: (ctx: { conditions: Conditions }) => unknown) => fn({ conditions }),
      revert,
    }),
  };
  const ScrollTrigger = { config: vi.fn(), update: vi.fn(), refresh: vi.fn(), clearScrollMemory: vi.fn(), create };
  const SplitText = { create: splitCreate };
  return {
    fx: { gsap, ScrollTrigger, SplitText } as unknown as Fx,
    revert,
    create,
    from,
    fromTo,
    timeline,
    timelineTo,
    splitCreate,
    ScrollTrigger,
    gsap,
    context,
    ctxRevert,
  };
}

function fakeDoc(): Document {
  const desk = {};
  const img = { closest: () => desk };
  const part = { getAttribute: () => '500' };
  const hero = {
    querySelector: () => part,
    querySelectorAll: () => [part, part],
  };
  const doc = {
    querySelectorAll: (s: string) => (s.includes('split-lines') ? [{}] : s.includes('artifact') ? [{}] : []),
    querySelector: (s: string) => (s.includes('parallax') ? img : s === '[data-hero]' ? hero : null),
  };
  return doc as unknown as Document;
}

const noop = (): (() => void) => () => undefined;

describe('createActs', () => {
  it('reduced motion builds only the calm set: artifact fades, no movement, no hero scrub, no line masks', () => {
    const f = fakeFx({ ok: false, desktop: true });
    createActs({ fx: f.fx, doc: fakeDoc(), onScroll: noop });
    expect(f.from).toHaveBeenCalledTimes(1);
    const [, vars] = f.from.mock.calls[0] as unknown as [unknown, Record<string, unknown>];
    expect(vars).toMatchObject({ opacity: 0 });
    expect(vars).not.toHaveProperty('y');
    expect(vars).not.toHaveProperty('clipPath');
    expect(f.splitCreate).not.toHaveBeenCalled();
    expect(f.timeline).not.toHaveBeenCalled();
    expect(f.fromTo).not.toHaveBeenCalled();
  });

  it('builds the hero scrub, reveal, split and one parallax on desktop', () => {
    const f = fakeFx({ ok: true, desktop: true });
    createActs({ fx: f.fx, doc: fakeDoc(), onScroll: noop });
    expect(f.from).toHaveBeenCalledTimes(1);
    expect(f.splitCreate).toHaveBeenCalledTimes(1);
    expect(f.timeline).toHaveBeenCalledTimes(1);
    expect(f.timelineTo).toHaveBeenCalled();
    expect(f.fromTo).toHaveBeenCalledTimes(1);
  });

  it('skips the parallax on small screens', () => {
    const f = fakeFx({ ok: true, desktop: false });
    createActs({ fx: f.fx, doc: fakeDoc(), onScroll: noop });
    expect(f.fromTo).not.toHaveBeenCalled();
    expect(f.from).toHaveBeenCalledTimes(1);
  });

  it('syncs Lenis to ScrollTrigger and disables lag smoothing', () => {
    const f = fakeFx({ ok: true, desktop: true });
    let tick: () => void = () => undefined;
    createActs({
      fx: f.fx,
      doc: fakeDoc(),
      onScroll: (cb) => {
        tick = cb;
        return () => undefined;
      },
    });
    tick();
    expect(f.ScrollTrigger.update).toHaveBeenCalled();
    expect(f.gsap.ticker.lagSmoothing).toHaveBeenCalledWith(0);
    expect(f.ScrollTrigger.refresh).toHaveBeenCalled();
  });

  it('dispose reverts once, unsubscribes and is idempotent', () => {
    const f = fakeFx({ ok: true, desktop: true });
    const off = vi.fn();
    const h = createActs({ fx: f.fx, doc: fakeDoc(), onScroll: () => off });
    h.dispose();
    h.dispose();
    expect(f.revert).toHaveBeenCalledTimes(1);
    expect(off).toHaveBeenCalledTimes(1);
    expect(f.ScrollTrigger.clearScrollMemory).toHaveBeenCalledTimes(1);
  });
});

describe('createActsController', () => {
  const ready = (): Promise<void> => Promise.resolve();

  it('ignores a stale init that was superseded by dispose', async () => {
    const f = fakeFx({ ok: true, desktop: true });
    let resolveLoad: (fx: Fx) => void = () => undefined;
    const load = (): Promise<Fx> => new Promise<Fx>((r) => (resolveLoad = r));
    const c = createActsController(fakeDoc(), load, ready);
    const pending = c.init(noop);
    c.dispose();
    resolveLoad(f.fx);
    await pending;
    expect(f.from).not.toHaveBeenCalled();
  });

  it('re-init disposes the previous build first', async () => {
    const f = fakeFx({ ok: true, desktop: true });
    const c = createActsController(fakeDoc(), () => Promise.resolve(f.fx), ready);
    await c.init(noop);
    await c.init(noop);
    expect(f.revert).toHaveBeenCalledTimes(1);
    c.dispose();
    expect(f.revert).toHaveBeenCalledTimes(2);
  });
});
