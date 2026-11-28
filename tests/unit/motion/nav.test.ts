import { describe, expect, it, vi } from 'vitest';
import { initNav } from '../../../src/motion/nav';

type Handler = (e: unknown) => void;

class FakeEl {
  attrs = new Map<string, string>();
  classes = new Set<string>();
  handlers = new Map<string, Handler>();
  textContent = '';
  focus = vi.fn();
  children: FakeEl[] = [];
  classList = {
    contains: (c: string) => this.classes.has(c),
    toggle: (c: string, on: boolean) => (on ? this.classes.add(c) : this.classes.delete(c)),
  };
  getAttribute = (n: string) => this.attrs.get(n) ?? null;
  setAttribute = (n: string, v: string) => this.attrs.set(n, v);
  addEventListener = (t: string, f: Handler) => this.handlers.set(t, f);
  removeEventListener = (t: string) => this.handlers.delete(t);
  contains = (n: unknown) => n === this || this.children.includes(n as FakeEl);
}

function build() {
  const header = new FakeEl();
  const button = new FakeEl();
  const map: Record<string, FakeEl | null> = { '.nav': header, '.nav-menu': button };
  const doc = { querySelector: (s: string) => map[s] ?? null } as unknown as Document;
  const nav = initNav({ doc });
  header.children = [button];
  const link = { closest: (s: string) => (s === '.nav-primary a' ? link : null) };
  return { header, button, nav, link };
}

describe('initNav menu', () => {
  it('toggles aria-expanded and nav-open on button click', () => {
    const t = build();
    t.button.handlers.get('click')?.({});
    expect(t.button.getAttribute('aria-expanded')).toBe('true');
    expect(t.header.classes.has('nav-open')).toBe(true);
    t.button.handlers.get('click')?.({});
    expect(t.button.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on a nav link click but ignores other clicks', () => {
    const t = build();
    t.button.handlers.get('click')?.({});
    t.header.handlers.get('click')?.({ target: { closest: () => null } });
    expect(t.header.classes.has('nav-open')).toBe(true);
    t.header.handlers.get('click')?.({ target: t.link });
    expect(t.header.classes.has('nav-open')).toBe(false);
  });

  it('Escape closes and returns focus to the button', () => {
    const t = build();
    t.header.handlers.get('keydown')?.({ key: 'Escape' });
    expect(t.button.focus).not.toHaveBeenCalled();
    t.button.handlers.get('click')?.({});
    t.header.handlers.get('keydown')?.({ key: 'Tab' });
    expect(t.header.classes.has('nav-open')).toBe(true);
    t.header.handlers.get('keydown')?.({ key: 'Escape' });
    expect(t.header.classes.has('nav-open')).toBe(false);
    expect(t.button.focus).toHaveBeenCalled();
  });

  it('closes when focus leaves the header', () => {
    const t = build();
    t.button.handlers.get('click')?.({});
    t.header.handlers.get('focusout')?.({ relatedTarget: t.button });
    expect(t.header.classes.has('nav-open')).toBe(true);
    t.header.handlers.get('focusout')?.({ relatedTarget: new FakeEl() });
    expect(t.header.classes.has('nav-open')).toBe(false);
  });
});

describe('initNav lifecycle', () => {
  it('is inert without the markup and destroy removes every listener', () => {
    const none = initNav({ doc: { querySelector: () => null } as unknown as Document });
    expect(() => none.destroy()).not.toThrow();
    const t = build();
    t.nav.destroy();
    expect(t.button.handlers.size).toBe(0);
    expect(t.header.handlers.size).toBe(0);
  });
});

import { HIDE_DELTA_PX, TOP_PX, glideFor, nextHideState } from '../../../src/motion/nav';

describe('nextHideState', () => {
  const shown = { hidden: false, anchorY: 2000 };
  const past = { heroEnd: 1500, pinned: false };

  it('always shows at the top, during the hero run and when pinned', () => {
    expect(nextHideState({ hidden: true, anchorY: 0 }, { ...past, y: TOP_PX })).toEqual({ hidden: false, anchorY: TOP_PX });
    expect(nextHideState({ hidden: true, anchorY: 900 }, { ...past, y: 1200 }).hidden).toBe(false);
    expect(nextHideState({ hidden: true, anchorY: 1600 }, { ...past, y: 2400, pinned: true }).hidden).toBe(false);
  });

  it('hides after scrolling down past the threshold and shows after scrolling up past it', () => {
    const down = nextHideState(shown, { ...past, y: 2000 + HIDE_DELTA_PX + 1 });
    expect(down.hidden).toBe(true);
    const up = nextHideState(down, { ...past, y: down.anchorY - HIDE_DELTA_PX - 1 });
    expect(up.hidden).toBe(false);
  });

  it('adds up small steps against the state, and follows steps with it', () => {
    let s = shown;
    for (let i = 1; i <= 3; i += 1) s = nextHideState(s, { ...past, y: 2000 + i * 3 });
    expect(s.hidden).toBe(true);
    const hidden = { hidden: true, anchorY: 3000 };
    expect(nextHideState(hidden, { ...past, y: 3004 })).toEqual({ hidden: true, anchorY: 3004 });
    expect(nextHideState(hidden, { ...past, y: 2996 })).toEqual({ hidden: true, anchorY: 3000 });
    expect(nextHideState(shown, { ...past, y: 1996 })).toEqual({ hidden: false, anchorY: 1996 });
  });
});

describe('glideFor', () => {
  it('returns the link box, or null for no link or a hidden one', () => {
    expect(glideFor({ offsetLeft: 40, offsetWidth: 90 })).toEqual({ x: 40, width: 90 });
    expect(glideFor({ offsetLeft: 0, offsetWidth: 0 })).toBeNull();
    expect(glideFor(null)).toBeNull();
  });
});

describe('initNav glide and auto-hide', () => {
  function link(left: number, width: number, current = false) {
    return {
      offsetLeft: left,
      offsetWidth: width,
      closest: (s: string) => (s === 'a' ? linkRef.self : null),
      current,
    };
  }
  const linkRef: { self: unknown } = { self: null };

  it('slides the highlight to the hovered link and back to the current one', () => {
    const glide = new FakeEl() as FakeEl & { style: Record<string, string>; offsetWidth: number };
    glide.style = {};
    glide.offsetWidth = 0;
    (glide.classList as unknown as { contains: (c: string) => boolean }).contains = (c) => glide.classes.has(c);
    const list = new FakeEl() as FakeEl & { querySelector: (s: string) => unknown };
    const cur = link(10, 50, true);
    list.querySelector = () => cur;
    const hovered = link(80, 70);
    linkRef.self = hovered;
    const map: Record<string, unknown> = { '[data-nav-glide]': glide, '.nav-links': list };
    const doc = { querySelector: (s: string) => map[s] ?? null, activeElement: null } as unknown as Document;
    const observed: unknown[] = [];
    class MO {
      constructor(public cb: () => void) {}
      observe = (t: unknown) => observed.push(t);
      disconnect = vi.fn();
    }
    const nav = initNav({ doc, MutationObserverCtor: MO as unknown as typeof MutationObserver });
    expect(observed).toEqual([list]);
    list.handlers.get('pointerover')?.({ target: hovered });
    expect(glide.style.transform).toBe('translateX(80px)');
    expect(glide.style.width).toBe('70px');
    expect(glide.classes.has('is-on')).toBe(true);
    list.handlers.get('pointerleave')?.({});
    expect(glide.style.transform).toBe('translateX(10px)');
    list.querySelector = () => null;
    list.handlers.get('focusout')?.({});
    expect(glide.classes.has('is-on')).toBe(false);
    nav.destroy();
    expect(list.handlers.size).toBe(0);
  });

  it('toggles is-hidden from scroll, and reveals when focus enters', () => {
    const header = new FakeEl();
    const hero = { offsetTop: 0, offsetHeight: 2700 };
    const map: Record<string, unknown> = { '.nav': header, '[data-hero]': hero };
    const doc = { querySelector: (s: string) => map[s] ?? null, activeElement: null } as unknown as Document;
    const winHandlers = new Map<string, () => void>();
    const win = {
      scrollY: 0,
      innerHeight: 900,
      requestAnimationFrame: (cb: () => void) => {
        cb();
        return 0;
      },
      cancelAnimationFrame: vi.fn(),
      addEventListener: (t: string, f: () => void) => winHandlers.set(t, f),
      removeEventListener: (t: string) => winHandlers.delete(t),
    };
    const nav = initNav({ doc, win: win as unknown as Window });
    win.scrollY = 1200;
    winHandlers.get('scroll')?.();
    expect(header.classes.has('is-hidden')).toBe(false);
    win.scrollY = 2000;
    winHandlers.get('scroll')?.();
    expect(header.classes.has('is-hidden')).toBe(true);
    header.handlers.get('focusin')?.({});
    expect(header.classes.has('is-hidden')).toBe(true);
    (doc as unknown as { activeElement: unknown }).activeElement = header;
    header.handlers.get('focusin')?.({});
    expect(header.classes.has('is-hidden')).toBe(false);
    nav.destroy();
    expect(winHandlers.size).toBe(0);
  });
});

describe('glide re-settles on layout changes (M10)', () => {
  it('observes the list with a ResizeObserver, re-settles on fonts.ready, disconnects on destroy', async () => {
    const glide = new FakeEl() as FakeEl & { style: Record<string, string>; offsetWidth: number };
    glide.style = {};
    glide.offsetWidth = 0;
    const list = new FakeEl() as FakeEl & { querySelector: (s: string) => unknown };
    let current = { offsetLeft: 10, offsetWidth: 50 };
    list.querySelector = () => current;
    let resolveFonts: () => void = () => undefined;
    const fonts = { ready: new Promise<void>((r) => (resolveFonts = r)) };
    const map: Record<string, unknown> = { '[data-nav-glide]': glide, '.nav-links': list };
    const doc = { querySelector: (s: string) => map[s] ?? null, activeElement: null, fonts } as unknown as Document;
    const ro: { cb?: () => void; observed: unknown[]; disconnect: ReturnType<typeof vi.fn> } = { observed: [], disconnect: vi.fn() };
    class RO {
      constructor(cb: () => void) {
        ro.cb = cb;
      }
      observe = (t: unknown) => ro.observed.push(t);
      disconnect = ro.disconnect;
    }
    const nav = initNav({ doc, ResizeObserverCtor: RO as unknown as typeof ResizeObserver });
    expect(ro.observed).toEqual([list]);
    current = { offsetLeft: 24, offsetWidth: 60 }; // wider glyphs after the webfont lands
    resolveFonts();
    await fonts.ready;
    await Promise.resolve();
    expect(glide.style.transform).toBe('translateX(24px)');
    current = { offsetLeft: 40, offsetWidth: 70 }; // breakpoint change
    ro.cb?.();
    expect(glide.style.transform).toBe('translateX(40px)');
    expect(glide.style.width).toBe('70px');
    nav.destroy();
    expect(ro.disconnect).toHaveBeenCalledTimes(1);
  });
});
