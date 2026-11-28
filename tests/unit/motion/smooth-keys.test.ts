import { describe, expect, it, vi } from 'vitest';
import { createSmoothKeys, keyDelta } from '../../../src/motion/smooth-keys';

function setup(over: { active?: boolean; y?: number } = {}) {
  const target = new EventTarget();
  const state = { y: over.y ?? 500, active: over.active ?? true, t: 1000 };
  const scrollTo = vi.fn<(y: number) => Promise<void>>(() => Promise.resolve());
  const off = createSmoothKeys({
    target,
    isActive: () => state.active,
    scrollTo,
    getScrollY: () => state.y,
    getMaxScroll: () => 5000,
    getViewportHeight: () => 800,
    now: () => state.t,
  });
  const press = (init: Record<string, unknown>, on?: Record<string, unknown>): Event => {
    const e = new Event('keydown', { cancelable: true });
    Object.assign(e, init);
    if (on) Object.defineProperty(e, 'target', { value: on });
    target.dispatchEvent(e);
    return e;
  };
  return { press, scrollTo, state, off };
}

describe('keyDelta', () => {
  it('maps paging, arrows and Home / End', () => {
    expect(keyDelta({ key: ' ' }, 800)).toBe(700);
    expect(keyDelta({ key: ' ', shiftKey: true }, 800)).toBe(-700);
    expect(keyDelta({ code: 'Space' }, 800)).toBe(700);
    expect(keyDelta({ key: 'PageDown' }, 800)).toBe(700);
    expect(keyDelta({ key: 'PageUp' }, 800)).toBe(-700);
    expect(keyDelta({ key: 'ArrowDown' }, 800)).toBe(80);
    expect(keyDelta({ key: 'ArrowUp' }, 800)).toBe(-80);
    expect(keyDelta({ key: 'Home' }, 800)).toBe('top');
    expect(keyDelta({ key: 'End' }, 800)).toBe('end');
    expect(keyDelta({ key: 'a' }, 800)).toBeNull();
  });
});

describe('createSmoothKeys', () => {
  it('eases PageDown through Lenis instead of the native jump', () => {
    const { press, scrollTo } = setup();
    const e = press({ key: 'PageDown' });
    expect(e.defaultPrevented).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith(1200);
  });

  it('chains repeated presses from the previous target', () => {
    const { press, scrollTo, state } = setup();
    press({ key: 'PageDown' });
    state.t += 100;
    press({ key: 'PageDown' });
    expect(scrollTo).toHaveBeenLastCalledWith(1900);
    state.t += 2000;
    state.y = 1900;
    press({ key: 'ArrowUp' });
    expect(scrollTo).toHaveBeenLastCalledWith(1820);
  });

  it('clamps to the document and handles Home and End', () => {
    const { press, scrollTo, state } = setup({ y: 4900 });
    press({ key: 'PageDown' });
    expect(scrollTo).toHaveBeenLastCalledWith(5000);
    state.t += 2000;
    press({ key: 'Home' });
    expect(scrollTo).toHaveBeenLastCalledWith(0);
  });

  it('leaves the browser alone when inactive, modified, or already at the top going up', () => {
    const a = setup({ active: false });
    expect(a.press({ key: 'PageDown' }).defaultPrevented).toBe(false);
    const b = setup();
    expect(b.press({ key: 'PageDown', ctrlKey: true }).defaultPrevented).toBe(false);
    const c = setup({ y: 0 });
    expect(c.press({ key: 'ArrowUp' }).defaultPrevented).toBe(false);
    expect(c.scrollTo).not.toHaveBeenCalled();
  });

  it('leaves controls that own the key (summary, buttons) to the browser', () => {
    const { press, scrollTo } = setup();
    const closest = (sel: string): unknown => (sel.includes('summary') ? {} : null);
    expect(press({ key: ' ' }, { closest }).defaultPrevented).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('ignores unrelated keys and stops listening after dispose', () => {
    const { press, scrollTo, off } = setup();
    expect(press({ key: 'a' }).defaultPrevented).toBe(false);
    off();
    press({ key: 'PageDown' });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
