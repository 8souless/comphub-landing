// L: the glass binding survives a degenerate quad, and initDeskVod returns a working cleanup.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESK_MONITOR, type DeskMonitor } from '../../src/content/desk-monitor';
import { bindDeskScreen } from '../../src/motion/desk-screen';
import { initDeskVod } from '../../src/scripts/desk-vod';

class Node_ {
  attrs = new Map<string, string>();
  props = new Map<string, string>();
  style = { setProperty: (k: string, v: string) => this.props.set(k, v) };
  className = '';
  textContent: string | null = null;
  children: Node_[] = [];
  offsetWidth = 1000;
  offsetHeight = 600;
  setAttribute(n: string, v: string): void {
    this.attrs.set(n, v);
  }
  append(...n: Node_[]): void {
    this.children.push(...n);
  }
  replaceChildren(...n: Node_[]): void {
    this.children = n;
  }
  dispatchEvent = vi.fn();
}

let roDisconnect = vi.fn();
let roCallback: () => void = () => undefined;
let ioCallback: (e: Array<{ isIntersecting: boolean; intersectionRatio?: number }>) => void = () => undefined;
const ioDisconnect = vi.fn();

beforeEach(() => {
  roDisconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        roCallback = cb;
      }
      observe = vi.fn();
      disconnect = roDisconnect;
    },
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: typeof ioCallback) {
        ioCallback = cb;
      }
      observe = vi.fn();
      disconnect = ioDisconnect;
    },
  );
  vi.stubGlobal('document', { createElement: () => new Node_() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  ioDisconnect.mockClear();
});

describe('bindDeskScreen', () => {
  it('maps the glass, then keeps the last mapping when a resize meets a degenerate quad', () => {
    const scene = new Node_();
    const screen = new Node_();
    const p = { x: 0.5, y: 0.5 };
    // Three collinear corners: squareToQuad throws RangeError('degenerate quad').
    const flat: DeskMonitor = { ...DESK_MONITOR, quad: [p, { x: 0.6, y: 0.5 }, { x: 0.7, y: 0.5 }, { x: 0.4, y: 0.5 }] };
    const unbind = bindDeskScreen(scene as unknown as HTMLElement, screen as unknown as HTMLElement, flat);
    expect(screen.attrs.has('data-mapped')).toBe(false);
    expect(() => roCallback()).not.toThrow();
    unbind();
    expect(roDisconnect).toHaveBeenCalledTimes(1);

    const good = new Node_();
    bindDeskScreen(scene as unknown as HTMLElement, good as unknown as HTMLElement);
    expect(good.attrs.has('data-mapped')).toBe(true);
    expect(good.props.get('transform')).toMatch(/^matrix3d\(/);
  });
});

describe('initDeskVod cleanup', () => {
  function root() {
    const nodes: Record<string, Node_> = {
      '[data-desk-screen]': new Node_(),
      '[data-desk-screen-link]': new Node_(),
      '[data-desk-screen-body]': new Node_(),
      '[data-desk-scene]': new Node_(),
      '[data-desk-player]': new Node_(),
    };
    return Object.assign(new Node_(), { querySelector: (s: string) => nodes[s] ?? null, nodes });
  }

  it('disconnects the viewport watch and the glass binding, and a late fetch renders nothing', async () => {
    const r = root();
    let release: (v: Response) => void = () => undefined;
    const f = vi.fn(() => new Promise<Response>((res) => (release = res))) as unknown as typeof fetch;
    const stop = initDeskVod(r as unknown as HTMLElement, f);
    expect(r.nodes['[data-desk-screen]']?.attrs.get('data-state')).toBe('loading');
    ioCallback([{ isIntersecting: true }]);
    stop();
    expect(ioDisconnect).toHaveBeenCalled();
    expect(roDisconnect).toHaveBeenCalledTimes(1);
    release({ ok: false } as Response);
    await new Promise((res) => setTimeout(res, 0));
    expect(r.nodes['[data-desk-screen]']?.attrs.get('data-state')).toBe('loading');
    expect(r.dispatchEvent).not.toHaveBeenCalled();
  });

  it('replays the broadcast only while the section is on screen (motion allowed), and stops on cleanup', async () => {
    const r = root();
    const preview =
      'https://d3fi1amfgojobc.cloudfront.net/b9d77d014393725927f2_thelastsafe_1/storyboards/2001-strip-0.jpg';
    const body = {
      status: 'ok',
      vods: [{ url: 'https://www.twitch.tv/videos/2001', createdAt: '2026-11-20T19:00:00Z', durationSec: 600, thumbnail: null, preview }],
    };
    const f = vi.fn(async () => ({ ok: true, json: async () => body }) as Response) as unknown as typeof fetch;
    const stop = initDeskVod(r as unknown as HTMLElement, f, true);
    ioCallback([{ isIntersecting: true }]);
    await new Promise((res) => setTimeout(res, 0));
    const state = () => r.nodes['[data-desk-screen]']?.attrs.get('data-state');
    expect(state()).toBe('vod');
    ioCallback([{ isIntersecting: true, intersectionRatio: 0.1 }]);
    expect(state()).toBe('vod');
    ioCallback([{ isIntersecting: true, intersectionRatio: 0.6 }]);
    expect(state()).toBe('play');
    expect(r.nodes['[data-desk-player]']?.children).toHaveLength(1);
    ioCallback([{ isIntersecting: false, intersectionRatio: 0 }]);
    expect(state()).toBe('vod');
    expect(r.nodes['[data-desk-player]']?.children).toHaveLength(0);
    ioDisconnect.mockClear();
    stop();
    expect(ioDisconnect).toHaveBeenCalledTimes(2);
  });

  it('never starts the replay when autoplay is off (data saver)', async () => {
    const r = root();
    const body = {
      status: 'ok',
      vods: [{ url: 'https://www.twitch.tv/videos/2001', createdAt: '2026-11-20T19:00:00Z', durationSec: 600, thumbnail: null,
        preview: 'https://d3fi1amfgojobc.cloudfront.net/x_1/storyboards/2001-strip-0.jpg' }],
    };
    const f = vi.fn(async () => ({ ok: true, json: async () => body }) as Response) as unknown as typeof fetch;
    initDeskVod(r as unknown as HTMLElement, f, false);
    ioCallback([{ isIntersecting: true }]);
    await new Promise((res) => setTimeout(res, 0));
    ioCallback([{ isIntersecting: true, intersectionRatio: 1 }]);
    expect(r.nodes['[data-desk-screen]']?.attrs.get('data-state')).toBe('vod');
  });

  it('returns a no-op without its markup', () => {
    const none = { querySelector: () => null } as unknown as HTMLElement;
    expect(() => initDeskVod(none)()).not.toThrow();
  });
});
