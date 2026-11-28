import { describe, expect, it, vi } from 'vitest';
import { createSmooth, smoothDisabled } from '../../../src/motion/smooth';

function fakeLenis() {
  const inst = {
    stop: vi.fn(),
    start: vi.fn(),
    destroy: vi.fn(),
    on: vi.fn(() => vi.fn()),
    scrollTo: vi.fn((_t: unknown, o?: { onComplete?: () => void }) => o?.onComplete?.()),
  };
  const create = vi.fn(() => inst);
  return { inst, create };
}

const enabledEnv = { reducedMotion: false, search: '' };

function fakeWin() {
  return { scrollTo: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
}

describe('smoothDisabled', () => {
  it('is false for a normal environment', () => {
    expect(smoothDisabled(false, '')).toBe(false);
  });
  it('is true for reduced motion', () => {
    expect(smoothDisabled(true, '')).toBe(true);
  });
  it.each(['?lenis=0', '?a=1&lenis=0'])('is true for %s', (q) => {
    expect(smoothDisabled(false, q)).toBe(true);
  });
  it('stays enabled for ?lenis=1', () => {
    expect(smoothDisabled(false, '?lenis=1')).toBe(false);
  });
});

describe('createSmooth enabled', () => {
  it('start creates one Lenis with autoRaf and lerp 0.1', () => {
    const { create } = fakeLenis();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    s.start();
    s.start();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ autoRaf: true, lerp: 0.1 }));
  });

  it('stop stops, start resumes, destroy destroys and allows a fresh start', () => {
    const { inst, create } = fakeLenis();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    s.start();
    s.stop();
    expect(inst.stop).toHaveBeenCalled();
    s.start();
    expect(inst.start).toHaveBeenCalled();
    s.destroy();
    expect(inst.destroy).toHaveBeenCalled();
    s.start();
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('scrollTo delegates to Lenis and resolves on completion', async () => {
    const { inst, create } = fakeLenis();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    s.start();
    await s.scrollTo(0);
    expect(inst.scrollTo).toHaveBeenCalledWith(0, expect.objectContaining({ onComplete: expect.any(Function) }));
  });

  it('element targets pass no extra offset (Lenis applies html scroll-padding-top itself) (A7)', async () => {
    const { inst, create } = fakeLenis();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    s.start();
    const el = {} as Element;
    await s.scrollTo(el);
    expect(inst.scrollTo).toHaveBeenCalledWith(el, expect.not.objectContaining({ offset: expect.anything() }));
  });

  it('stop and destroy before start are safe', () => {
    const { create } = fakeLenis();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    expect(() => {
      s.stop();
      s.destroy();
    }).not.toThrow();
  });

  it('scrollTo before start uses the native fallback', async () => {
    const { create } = fakeLenis();
    const win = fakeWin();
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true, win: win as never, settleMs: 0 });
    await s.scrollTo(0);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});

describe('createSmooth disabled paths', () => {
  it.each([
    ['reduced motion', { reducedMotion: true, search: '' }, true],
    ['?lenis=0', { reducedMotion: false, search: '?lenis=0' }, true],
    ['no window (SSR)', { reducedMotion: false, search: '' }, false],
  ])('%s never creates Lenis', (_n, env, hasWindow) => {
    const { create } = fakeLenis();
    const s = createSmooth({ ...env, create, hasWindow });
    s.start();
    s.stop();
    s.destroy();
    expect(create).not.toHaveBeenCalled();
  });

  it('scrollTo falls back to native scrollIntoView with smooth behaviour', async () => {
    const scrollIntoView = vi.fn();
    const s = createSmooth({
      reducedMotion: false,
      search: '?lenis=0',
      create: vi.fn(),
      hasWindow: true,
      win: fakeWin() as never,
      settleMs: 0,
    });
    await s.scrollTo({ scrollIntoView } as unknown as Element);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('reduced motion uses behavior auto; numeric targets use window.scrollTo', async () => {
    const scrollIntoView = vi.fn();
    const win = fakeWin();
    const s = createSmooth({
      reducedMotion: true,
      search: '',
      create: vi.fn(),
      hasWindow: true,
      win: win as never,
      settleMs: 0,
    });
    await s.scrollTo({ scrollIntoView } as unknown as Element);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
    await s.scrollTo(0);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('scrollTo is a no-op without a window', async () => {
    const s = createSmooth({ reducedMotion: false, search: '', create: vi.fn(), hasWindow: false });
    await expect(s.scrollTo(0)).resolves.toBeUndefined();
  });
});

describe('createSmooth onScroll', () => {
  it('subscribes through Lenis once started and returns its unsubscribe', () => {
    const { inst, create } = fakeLenis();
    const off = vi.fn();
    inst.on.mockReturnValue(off);
    const s = createSmooth({ ...enabledEnv, create, hasWindow: true });
    s.start();
    const cb = vi.fn();
    expect(s.onScroll(cb)).toBe(off);
    expect(inst.on).toHaveBeenCalledWith('scroll', cb);
  });
  it('is a no-op when Lenis is disabled', () => {
    const { create } = fakeLenis();
    const s = createSmooth({ reducedMotion: true, search: '', create, hasWindow: true });
    s.start();
    expect(() => s.onScroll(() => undefined)()).not.toThrow();
    expect(create).not.toHaveBeenCalled();
  });
});
