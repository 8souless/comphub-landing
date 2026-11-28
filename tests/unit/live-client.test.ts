import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  channelUrl,
  embedUrl,
  degradedLive,
  fetchLive,
  nextPlayback,
  initLive,
  parseLive,
  pickPlayback,
  statusText,
  type LiveDeps,
} from '../../src/scripts/live-client';
import { emptyLive } from '../../src/lib/live';
import type { ChannelStatus, LiveResponse } from '../../src/lib/live-types';

const ch = (o: Partial<ChannelStatus> = {}): ChannelStatus => ({
  name: 'thelastsafe', live: false, title: null, viewers: null, lastVod: null, ...o,
});
const res = (channels: ChannelStatus[], upcoming: LiveResponse['tournaments']['upcoming'] = []): LiveResponse => ({
  channels, tournaments: { upcoming, past: [] }, updatedAt: 'x',
});
const vod = { id: '55', title: 'Show', date: null, duration: null, thumbnail: null };

describe('pickPlayback', () => {
  it('prefers a live channel', () => {
    expect(pickPlayback(res([ch({ live: true, title: 'Hi', lastVod: vod })]))).toEqual({ kind: 'live', channel: 'thelastsafe', title: 'Hi' });
  });
  it('uses a live tournament stream when no channel is live', () => {
    const t = { slug: 's', name: 'Cup', date: null, host: null, status: 'live' as const, format: { teamSize: null, games: null, mode: 'placement' as const, targetScore: null }, stream: 'foo', url: 'u', leaderboard: null };
    expect(pickPlayback(res([ch()], [t]))).toEqual({ kind: 'live', channel: 'foo', title: 'Cup' });
  });
  it('falls back to the last VOD', () => {
    expect(pickPlayback(res([ch({ lastVod: vod })]))).toEqual({ kind: 'vod', channel: 'thelastsafe', videoId: '55', title: 'Show' });
  });
  it('is none with nothing, and with empty or garbage input', () => {
    expect(pickPlayback(res([ch()]))).toEqual({ kind: 'none', channel: 'thelastsafe' });
    expect(pickPlayback(emptyLive())).toEqual({ kind: 'none', channel: 'thelastsafe' });
    expect(pickPlayback({} as LiveResponse).kind).toBe('none');
  });
  it('rejects unsafe logins and VOD ids', () => {
    expect(pickPlayback(res([ch({ name: 'a b', live: true })])).kind).toBe('none');
    expect(pickPlayback(res([ch({ lastVod: { ...vod, id: '1&x=2' } })])).kind).toBe('none');
  });
});

describe('statusText and embedUrl', () => {
  it('writes text for each mode', () => {
    expect(statusText({ kind: 'live', channel: 'a', title: 'T' })).toBe('Live now: T');
    expect(statusText({ kind: 'live', channel: 'a', title: null })).toBe('Live now');
    expect(statusText({ kind: 'vod', channel: 'a', videoId: '1', title: 'T' })).toBe('Off air · Latest broadcast on Twitch');
    expect(statusText({ kind: 'vod', channel: 'a', videoId: '1', title: null })).toBe('Off air · Latest broadcast on Twitch');
    expect(statusText({ kind: 'none', channel: 'a' })).toMatch(/Off air/);
  });
  it('builds player urls on the whitelisted host', () => {
    expect(embedUrl({ kind: 'live', channel: 'abc', title: null }, 'example.com')).toBe('https://player.twitch.tv/?channel=abc&parent=example.com');
    expect(embedUrl({ kind: 'vod', channel: 'abc', videoId: '9', title: null }, 'localhost')).toBe('https://player.twitch.tv/?video=v9&parent=localhost');
  });
  it('refuses none, bad hostnames and bad ids', () => {
    expect(embedUrl({ kind: 'none', channel: 'a' }, 'x.com')).toBeNull();
    expect(embedUrl({ kind: 'live', channel: 'a', title: null }, '')).toBeNull();
    expect(embedUrl({ kind: 'live', channel: 'a', title: null }, 'x.com/evil')).toBeNull();
    expect(embedUrl({ kind: 'live', channel: 'a b', title: null }, 'x.com')).toBeNull();
    expect(embedUrl({ kind: 'vod', channel: 'a', videoId: 'x', title: null }, 'x.com')).toBeNull();
  });
  it('channelUrl falls back to the default channel', () => {
    expect(channelUrl('abc')).toBe('https://www.twitch.tv/abc');
    expect(channelUrl('../x')).toBe('https://www.twitch.tv/thelastsafe');
  });
});

describe('parseLive', () => {
  it('rebuilds channels and tournaments field by field, dropping bad items', () => {
    const out = parseLive({
      channels: [{ name: 'ok', live: 'yes', title: 5, viewers: 'x', lastVod: { id: 'bad' } }, { name: '../x' }, 7, null],
      tournaments: {
        upcoming: [{ slug: 's', name: 'N', status: 'live', stream: 'a b', extra: 1 }, { slug: 's', name: 'N', status: 'weird' }],
        past: 'nope',
      },
      degraded: true,
    });
    expect(out?.channels).toEqual([{ name: 'ok', live: null, title: null, viewers: null, lastVod: null }]);
    expect(out?.tournaments.upcoming).toEqual([
      { slug: 's', name: 'N', date: null, host: null, status: 'live', format: { teamSize: null, games: null, mode: 'placement', targetScore: null }, stream: null, url: '', leaderboard: null },
    ]);
    expect(out?.tournaments.past).toEqual([]);
    expect(out?.degraded).toBe(true);
  });
  it('keeps a valid VOD', () => {
    const out = parseLive({ channels: [{ name: 'a', live: false, lastVod: { id: '5', title: 'T', duration: 9 } }], tournaments: {} });
    expect(out?.channels[0]?.lastVod).toMatchObject({ id: '5', title: 'T', duration: 9 });
  });
  it('is null for non-objects, missing channels or tournaments', () => {
    expect(parseLive(null)).toBeNull();
    expect(parseLive([])).toBeNull();
    expect(parseLive({ channels: [] })).toBeNull();
    expect(parseLive({ channels: [], tournaments: [] })).toBeNull();
  });
});

describe('fetchLive', () => {
  const f = (v: unknown) => vi.fn(async () => v) as unknown as typeof fetch;
  it('returns the validated body', async () => {
    const body = res([ch()]);
    expect(await fetchLive(f({ ok: true, json: async () => body }))).toEqual({ ...body, degraded: false });
  });
  it('accepts an abort signal and returns emptyLive when aborted', async () => {
    const ctrl = new AbortController();
    const aborting = vi.fn(async (_u: string, init?: RequestInit) => {
      ctrl.abort();
      if (init?.signal?.aborted) throw new Error('aborted');
      return { ok: true, json: async () => res([ch()]) };
    }) as unknown as typeof fetch;
    expect((await fetchLive(aborting, ctrl.signal)).channels).toEqual([]);
  });
  it('returns emptyLive on http error, bad shape, null and throw', async () => {
    expect((await fetchLive(f({ ok: false }))).channels).toEqual([]);
    expect((await fetchLive(f({ ok: true, json: async () => ({ channels: 'x' }) }))).channels).toEqual([]);
    expect((await fetchLive(f({ ok: true, json: async () => null }))).channels).toEqual([]);
    expect((await fetchLive(vi.fn(async () => { throw new Error('x'); }) as unknown as typeof fetch)).channels).toEqual([]);
  });
});

// ---- fake DOM -------------------------------------------------------------
type Fn = (e: { preventDefault(): void }) => void;
function fakeEl(tagName = 'BUTTON') {
  const attrs: Record<string, string> = {};
  const listeners: Record<string, Fn[]> = {};
  return {
    tagName, textContent: '' as string | null, attrs, listeners, children: [] as unknown[],
    setAttribute: (k: string, v: string) => { attrs[k] = v; },
    addEventListener: (t: string, fn: Fn) => { (listeners[t] ||= []).push(fn); },
    appendChild(c: unknown) { this.children.push(c); },
    replaceChildren() { this.children = []; },
    showModal: vi.fn(), close: vi.fn(),
    fire(t: string) { const e = { preventDefault: vi.fn() }; (listeners[t] || []).forEach((l) => l(e)); return e; },
  };
}
function setup(response: LiveResponse | Error, buttonTag = 'BUTTON') {
  const els = { button: fakeEl(buttonTag), status: fakeEl('P'), dialog: fakeEl('DIALOG'), embed: fakeEl('DIV'), close: fakeEl() };
  const docL: Record<string, () => void> = {};
  const map: Record<string, unknown> = {
    '[data-live-open]': els.button, '[data-live]': els.status, '#live-dialog': els.dialog,
    '[data-live-embed]': els.embed, '[data-live-close]': els.close,
  };
  let tick: () => void = () => {};
  const deps = {
    doc: {
      querySelector: (s: string) => map[s] ?? null,
      createElement: () => fakeEl('IFRAME'),
      visibilityState: 'visible',
      addEventListener: (t: string, fn: () => void) => { docL[t] = fn; },
    },
    hostname: 'site.example',
    open: vi.fn(),
    setInterval: (fn: () => void) => { tick = fn; return 1; },
    fetchLive: vi.fn(async () => { if (response instanceof Error) throw response; return response; }),
  };
  return { els, deps: deps as unknown as LiveDeps & typeof deps, docL, tick: () => tick() };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => vi.restoreAllMocks());

describe('initLive', () => {
  it('returns null when the markup is absent', () => {
    const s = setup(emptyLive());
    (s.deps.doc as { querySelector: unknown }).querySelector = () => null;
    expect(initLive(s.deps)).toBeNull();
  });

  it('shows live status, opens the player only on click, removes it on close', async () => {
    const s = setup(res([ch({ live: true, title: 'Big' })]));
    initLive(s.deps);
    await flush();
    expect(s.els.status.textContent).toBe('Live now: Big');
    expect(s.els.status.attrs['data-mode']).toBe('live');
    expect(s.els.embed.children).toHaveLength(0);

    const e = s.els.button.fire('click');
    expect(e.preventDefault).toHaveBeenCalled();
    expect(s.els.dialog.showModal).toHaveBeenCalled();
    const frame = s.els.embed.children[0] as ReturnType<typeof fakeEl>;
    expect(frame.attrs['src']).toBe('https://player.twitch.tv/?channel=thelastsafe&parent=site.example');
    expect(frame.attrs['title']).toBe('Live now: Big');
    expect(frame.attrs['sandbox']).toContain('allow-scripts');

    s.els.close.fire('click');
    expect(s.els.embed.children).toHaveLength(0);
    expect(s.els.dialog.close).toHaveBeenCalled();

    s.els.button.fire('click');
    expect(s.els.embed.children).toHaveLength(1);
    s.els.dialog.fire('close');
    expect(s.els.embed.children).toHaveLength(0);
  });

  it('plays the last VOD when offline', async () => {
    const s = setup(res([ch({ lastVod: vod })]));
    initLive(s.deps);
    await flush();
    expect(s.els.status.textContent).toBe('Off air · Latest broadcast on Twitch');
    s.els.button.fire('click');
    expect((s.els.embed.children[0] as ReturnType<typeof fakeEl>).attrs['src']).toContain('video=v55');
  });

  it('opens Twitch in a new tab when nothing is playable (button)', async () => {
    const s = setup(res([ch()]));
    initLive(s.deps);
    await flush();
    expect(s.els.status.attrs['data-mode']).toBe('none');
    s.els.button.fire('click');
    expect(s.deps.open).toHaveBeenCalledWith('https://www.twitch.tv/thelastsafe', '_blank', 'noopener,noreferrer');
    expect(s.els.dialog.showModal).not.toHaveBeenCalled();
  });

  it('links an anchor button to Twitch with rel noopener', async () => {
    const s = setup(res([ch()]), 'A');
    initLive(s.deps);
    await flush();
    expect(s.els.button.attrs).toMatchObject({ href: 'https://www.twitch.tv/thelastsafe', target: '_blank', rel: 'noopener noreferrer' });
    const e = s.els.button.fire('click');
    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(s.deps.open).not.toHaveBeenCalled();
  });

  it('falls back to the empty text on fetch failure', async () => {
    const s = setup(new Error('down'));
    initLive(s.deps);
    await flush();
    expect(s.els.status.textContent).toMatch(/Off air/);
  });

  it('refreshes on the interval and on visibility, only while visible, never overlapping', async () => {
    const s = setup(res([ch()]));
    const refresh = initLive(s.deps);
    await flush();
    expect(s.deps.fetchLive).toHaveBeenCalledTimes(1);
    s.tick();
    s.docL['visibilitychange']?.(); // overlaps the tick: skipped
    expect(s.deps.fetchLive).toHaveBeenCalledTimes(2);
    await flush();
    s.docL['visibilitychange']?.();
    expect(s.deps.fetchLive).toHaveBeenCalledTimes(3);
    await flush();
    (s.deps.doc as { visibilityState: string }).visibilityState = 'hidden';
    s.tick();
    s.docL['visibilitychange']?.();
    expect(s.deps.fetchLive).toHaveBeenCalledTimes(3);
    await refresh?.(true);
    expect(s.deps.fetchLive).toHaveBeenCalledTimes(4);
  });

  it('never lets a slower old response overwrite a newer one', async () => {
    const s = setup(emptyLive());
    const pending: Array<(r: LiveResponse) => void> = [];
    const signals: Array<AbortSignal | undefined> = [];
    s.deps.fetchLive = vi.fn((signal?: AbortSignal) => {
      signals.push(signal);
      return new Promise<LiveResponse>((resolve) => pending.push(resolve));
    });
    const refresh = initLive(s.deps);
    const second = refresh?.(true); // aborts the first
    expect(signals[0]?.aborted).toBe(true);
    pending[1]?.(res([ch({ live: true, title: 'New' })]));
    await second;
    pending[0]?.(res([ch({ lastVod: vod })])); // old, slower
    await flush();
    expect(s.els.status.textContent).toBe('Live now: New');
  });

  it('writes the status text only when it changed', async () => {
    const s = setup(res([ch({ live: true, title: 'Same' })]));
    let writes = 0;
    let value: string | null = '';
    Object.defineProperty(s.els.status, 'textContent', { get: () => value, set: (v) => { writes++; value = v; } });
    const refresh = initLive(s.deps);
    await flush();
    await refresh?.(true);
    await refresh?.(true);
    expect(writes).toBe(1);
  });

  it('does nothing on click when the dialog is missing', async () => {
    const s = setup(res([ch({ live: true })]));
    const orig = s.deps.doc.querySelector;
    (s.deps.doc as { querySelector: unknown }).querySelector = (sel: string) => (sel === '#live-dialog' ? null : orig(sel));
    initLive(s.deps);
    await flush();
    expect(() => s.els.button.fire('click')).not.toThrow();
    expect(s.els.embed.children).toHaveLength(0);
  });
});

describe('degraded refreshes keep the last good playback (M3)', () => {
  it('nextPlayback keeps a playable previous one only when the response is degraded and has nothing playable', () => {
    const live = pickPlayback(res([ch({ live: true, title: 'On' })]));
    expect(nextPlayback(live, degradedLive())).toBe(live);
    expect(nextPlayback(live, res([ch()])).kind).toBe('none'); // a real "offline" answer still flips
    expect(nextPlayback(null, degradedLive()).kind).toBe('none');
    expect(nextPlayback({ kind: 'none', channel: 'thelastsafe' }, degradedLive()).kind).toBe('none');
    const vodNow = nextPlayback(live, { ...res([ch({ lastVod: vod })]), degraded: true });
    expect(vodNow.kind).toBe('vod'); // degraded but playable: use the new data
  });

  it('a failed refresh after a live one leaves the card live, not Off air', async () => {
    const s = setup(res([ch({ live: true, title: 'Big' })]));
    const refresh = initLive(s.deps);
    await flush();
    expect(s.els.status.textContent).toBe('Live now: Big');
    s.deps.fetchLive = vi.fn(async () => { throw new Error('down'); });
    await refresh?.(true);
    expect(s.els.status.textContent).toBe('Live now: Big');
    s.deps.fetchLive = vi.fn(async () => degradedLive());
    await refresh?.(true);
    expect(s.els.status.attrs['data-mode']).toBe('live');
    s.els.button.fire('click');
    expect((s.els.embed.children[0] as ReturnType<typeof fakeEl>).attrs['src']).toContain('channel=thelastsafe');
  });

  it('fetchLive marks failures as degraded and a good body as not degraded', async () => {
    const f = (v: unknown) => vi.fn(async () => v) as unknown as typeof fetch;
    expect((await fetchLive(f({ ok: false }))).degraded).toBe(true);
    expect((await fetchLive(vi.fn(async () => { throw new Error('x'); }) as unknown as typeof fetch)).degraded).toBe(true);
    expect((await fetchLive(f({ ok: true, json: async () => res([ch()]) }))).degraded).toBe(false);
  });
});

describe('fetchLive without AbortSignal.any (H2)', () => {
  it('passes one plain controller signal that follows the caller and the timeout', async () => {
    const anySpy = vi.spyOn(AbortSignal, 'any');
    const ctrl = new AbortController();
    let seen: AbortSignal | undefined;
    const hang = vi.fn((_u: string, init?: RequestInit) => {
      seen = init?.signal ?? undefined;
      return new Promise((_r, reject) => seen?.addEventListener('abort', () => reject(new Error('aborted'))));
    }) as unknown as typeof fetch;
    const pending = fetchLive(hang, ctrl.signal, 10_000);
    ctrl.abort();
    expect((await pending).degraded).toBe(true);
    expect(seen?.aborted).toBe(true);
    expect((await fetchLive(hang, undefined, 5)).degraded).toBe(true); // timeout alone
    expect(anySpy).not.toHaveBeenCalled();
  });
});
