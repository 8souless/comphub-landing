import { describe, expect, it, vi } from 'vitest';
import { initIntro } from '../../src/scripts/intro';

class FakeEl extends EventTarget {
  dataset: Record<string, string> = {};
  classes = new Set<string>();
  classList = {
    add: (c: string) => this.classes.add(c),
    toggle: (c: string, on: boolean) => (on ? this.classes.add(c) : this.classes.delete(c)),
  };
  textContent = '';
  muted = false;
  preload = '';
  src = '';
  currentTime = 0;
  readyState = 4;
  pause = vi.fn();
  play = vi.fn(() => Promise.resolve());
  children: Record<string, FakeEl> = {};
  querySelector = (s: string) => this.children[s] ?? null;
}

interface Options {
  reduced?: boolean;
  seen?: boolean;
  playRejects?: boolean;
  mobile?: boolean;
}

function setup(opts: Options = {}) {
  const root = new FakeEl();
  const film = new FakeEl();
  film.dataset = { srcDesktop: 'd.mp4', srcMobile: 'm.mp4' };
  if (opts.playRejects) film.play = vi.fn(() => Promise.reject(new Error('NotAllowed')));
  const button = new FakeEl();
  root.children = { '[data-hero-film]': film, '[data-hero-skip]': button };
  const html = new FakeEl();
  const doc = Object.assign(new EventTarget(), {
    documentElement: html,
    querySelector: (s: string) => (s === '[data-hero]' ? root : null),
  });
  const win = Object.assign(new EventTarget(), {
    scrollY: 0,
    scrollTo: vi.fn(),
    matchMedia: (q: string) => ({ matches: q.includes('reduce') ? !!opts.reduced : !!opts.mobile }),
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
    clearTimeout: (id: number) => clearTimeout(id),
  });
  const store = new Map<string, string>(opts.seen ? [['comphub:intro-seen', '1']] : []);
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  const intro = initIntro({ doc: doc as unknown as Document, win: win as unknown as Window, storage });
  return { intro, root, film, button, html, win, store };
}

describe('initIntro', () => {
  it('returns null without the hero markup', () => {
    const doc = { querySelector: () => null, documentElement: {} };
    expect(initIntro({ doc: doc as unknown as Document, win: {} as Window, storage: null })).toBeNull();
  });

  it('plays the desktop film muted, shows Skip and lands on the end state when it finishes', () => {
    const t = setup();
    expect(t.film.src).toBe('d.mp4');
    expect(t.film.muted).toBe(true);
    expect(t.html.classes.has('intro-play')).toBe(true);
    expect(t.button.textContent).toBe('Skip intro');
    expect(t.root.classes.has('is-done')).toBe(false);
    t.film.currentTime = 3.2;
    t.film.dispatchEvent(new Event('timeupdate'));
    expect(t.root.classes.has('is-copy')).toBe(true);
    t.film.dispatchEvent(new Event('ended'));
    expect(t.root.classes.has('is-done')).toBe(true);
    expect(t.button.textContent).toBe('Replay intro');
    expect(t.store.get('comphub:intro-seen')).toBe('1');
  });

  it('uses the mobile film on narrow screens', () => {
    expect(setup({ mobile: true }).film.src).toBe('m.mp4');
  });

  it('jumps to the end state when seen this session or reduced motion, without loading a film', () => {
    for (const o of [{ seen: true }, { reduced: true }]) {
      const t = setup(o);
      expect(t.root.classes.has('is-done')).toBe(true);
      expect(t.film.play).not.toHaveBeenCalled();
      expect(t.film.src).toBe('');
    }
  });

  it('falls back to the end state when play() is rejected', async () => {
    const t = setup({ playRejects: true });
    await Promise.resolve();
    await Promise.resolve();
    expect(t.root.classes.has('is-done')).toBe(true);
    expect(t.root.dataset['introEnd']).toBe('blocked');
  });

  it('Skip, scroll and an early pause end it; Replay restarts it', () => {
    const skip = setup();
    skip.button.dispatchEvent(new Event('click'));
    expect(skip.root.dataset['introEnd']).toBe('skip');

    const scrolled = setup();
    scrolled.win.scrollY = 50;
    scrolled.win.dispatchEvent(new Event('scroll'));
    expect(scrolled.root.dataset['introEnd']).toBe('scroll');

    const paused = setup();
    paused.film.dispatchEvent(new Event('pause'));
    expect(paused.root.classes.has('is-done')).toBe(true);

    const again = setup({ seen: true });
    again.button.dispatchEvent(new Event('click'));
    expect(again.win.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(again.film.play).toHaveBeenCalled();
  });

  it('gives up after the load timeout when the film never starts', () => {
    vi.useFakeTimers();
    const t = setup();
    vi.advanceTimersByTime(2600);
    expect(t.root.dataset['introEnd']).toBe('timeout');
    vi.useRealTimers();
  });
});

describe('hero copy is inert while hidden (A6)', () => {
  function withCopy(opts: { seen?: boolean } = {}) {
    const copy = { inert: false };
    const root = new FakeEl();
    const film = new FakeEl();
    film.dataset = { srcDesktop: 'd.mp4', srcMobile: 'm.mp4' };
    root.children = { '[data-hero-film]': film, '[data-hero-skip]': new FakeEl(), '[data-hero-copy]': copy as unknown as FakeEl };
    const doc = Object.assign(new EventTarget(), {
      documentElement: new FakeEl(),
      querySelector: (s: string) => (s === '[data-hero]' ? root : null),
    });
    const win = Object.assign(new EventTarget(), {
      scrollY: 0,
      scrollTo: vi.fn(),
      matchMedia: () => ({ matches: false }),
      setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
      clearTimeout: (id: number) => clearTimeout(id),
    });
    const store = new Map<string, string>(opts.seen ? [['comphub:intro-seen', '1']] : []);
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const intro = initIntro({ doc: doc as unknown as Document, win: win as unknown as Window, storage });
    return { copy, film, intro };
  }

  it('is inert during the film, reachable once the copy rises, and stays reachable at the end', () => {
    const t = withCopy();
    expect(t.copy.inert).toBe(true);
    t.film.currentTime = 3.2;
    t.film.dispatchEvent(new Event('timeupdate'));
    expect(t.copy.inert).toBe(false);
    t.film.dispatchEvent(new Event('ended'));
    expect(t.copy.inert).toBe(false);
  });

  it('is never inert on a skipped intro (repeat visit) and goes inert again on replay', () => {
    const t = withCopy({ seen: true });
    expect(t.copy.inert).toBe(false);
    t.intro?.replay();
    expect(t.copy.inert).toBe(true);
    t.intro?.finish('skip');
    expect(t.copy.inert).toBe(false);
  });
});
