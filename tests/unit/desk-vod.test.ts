import { describe, expect, it, vi } from 'vitest';
import {
  canAutoplay,
  formatDuration,
  formatVodDate,
  loadLatestVod,
  parseLatestVod,
  renderScreen,
  vodLinkLabel,
  type Doc,
  type El,
  type ScreenParts,
} from '../../src/scripts/desk-vod';
import { DESK_COPY, PAST_BROADCASTS_URL } from '../../src/content/desk-monitor';

/** A tiny element fake: enough DOM for the renderer (no innerHTML anywhere). */
class FakeEl implements El {
  className = '';
  textContent: string | null = null;
  readonly attrs = new Map<string, string>();
  children: FakeEl[] = [];
  constructor(readonly tag: string) {}
  setAttribute(name: string, value: string): void {
    this.attrs.set(name, value);
  }
  append(...nodes: El[]): void {
    this.children = [...this.children, ...(nodes as FakeEl[])];
  }
  replaceChildren(...nodes: El[]): void {
    this.children = [...(nodes as FakeEl[])];
  }
  all(): FakeEl[] {
    return this.children.flatMap((c) => [c, ...c.all()]);
  }
  text(): string {
    return [this.textContent ?? '', ...this.children.map((c) => c.text())].join(' ').trim();
  }
}

const doc: Doc = { createElement: (tag) => new FakeEl(tag) };
const parts = (): ScreenParts & { screen: FakeEl; link: FakeEl; body: FakeEl; player: FakeEl } => ({
  screen: new FakeEl('div'),
  link: new FakeEl('a'),
  body: new FakeEl('span'),
  player: new FakeEl('div'),
});
const STRIP =
  'https://d3fi1amfgojobc.cloudfront.net/b9d77d014393725927f2_thelastsafe_319558023910_1795634108/storyboards/2001-strip-0.jpg';

const vod = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: '2001',
  title: 'Grand final: Team Alpha wins',
  createdAt: '2026-11-20T19:00:00Z',
  durationSec: 11_520,
  thumbnail: 'https://static-cdn.jtvnw.net/cf_vods/abc/thumb-640x360.jpg',
  url: 'https://www.twitch.tv/videos/2001',
  login: 'thelastsafe',
  ...over,
});
const envelope = (vods: unknown[], status = 'ok'): unknown => ({ status, vods, updatedAt: '2026-11-26T10:00:00Z' });

describe('parseLatestVod', () => {
  it('picks the most recent valid broadcast regardless of order', () => {
    const latest = parseLatestVod(
      envelope([
        vod(),
        vod({ id: '2002', url: 'https://www.twitch.tv/videos/2002', createdAt: '2026-11-24T19:00:00Z' }),
        vod({ id: '1999', url: 'https://www.twitch.tv/videos/1999', createdAt: '2026-10-01T19:00:00Z' }),
      ]),
    );
    expect(latest?.url).toBe('https://www.twitch.tv/videos/2002');
    expect(latest?.durationSec).toBe(11_520);
  });

  it('drops VODs with foreign urls, bad dates or durations, and foreign thumbnail hosts', () => {
    const r = parseLatestVod(
      envelope([
        vod({ url: 'https://evil.example/videos/1', createdAt: '2026-11-25T00:00:00Z' }),
        vod({ url: 'javascript:alert(1)' }),
        vod({ createdAt: 'yesterday' }),
        vod({ durationSec: -4 }),
        vod({ createdAt: '1999-01-01T00:00:00Z' }),
        vod({ id: '7', url: 'https://www.twitch.tv/videos/7', thumbnail: 'https://evil.example/x.jpg' }),
      ]),
    );
    expect(r?.url).toBe('https://www.twitch.tv/videos/7');
    expect(r?.thumbnail).toBeNull();
  });

  it('returns null for failures, empty lists and junk', () => {
    expect(parseLatestVod(envelope([vod()], 'blocked'))).toBeNull();
    expect(parseLatestVod(envelope([]))).toBeNull();
    expect(parseLatestVod(null)).toBeNull();
    expect(parseLatestVod({ status: 'ok', vods: 'x' })).toBeNull();
    expect(parseLatestVod([vod()])).toBeNull();
  });
});

describe('parseLatestVod preview', () => {
  it('keeps a valid storyboard strip and drops a foreign one', () => {
    expect(parseLatestVod(envelope([vod({ preview: STRIP })]))?.preview).toBe(STRIP);
    expect(parseLatestVod(envelope([vod({ preview: 'https://evil.example/storyboards/1-strip-0.jpg' })]))?.preview).toBeNull();
    expect(parseLatestVod(envelope([vod()]))?.preview).toBeNull();
  });
});

describe('canAutoplay', () => {
  const win = (saveData?: boolean) => ({ navigator: saveData === undefined ? {} : { connection: { saveData } } });
  it('replays unless the data saver is on (reduced motion still replays, with calmer cuts in CSS)', () => {
    expect(canAutoplay(win())).toBe(true);
    expect(canAutoplay(win(false))).toBe(true);
    expect(canAutoplay(win(true))).toBe(false);
    expect(canAutoplay({})).toBe(true);
  });
});

describe('formatters', () => {
  it('formats the date in en-GB and the duration in hours and minutes', () => {
    expect(formatVodDate(Date.UTC(2026, 10, 20, 19), 'UTC')).toBe('20 Nov 2026');
    expect(formatDuration(11_520)).toBe('3h 12m');
    expect(formatDuration(3_660)).toBe('1h 01m');
    expect(formatDuration(2_880)).toBe('48m');
    expect(formatDuration(5)).toBe('1m');
  });

  it('labels the screen link starting with its visible text (label in name), then the new-tab hint', () => {
    const v = parseLatestVod(envelope([vod()]))!;
    const label = vodLinkLabel(v, 'UTC');
    expect(label).toBe('Latest broadcast, 20 Nov 2026, 3h 12m: watch on Twitch (opens in a new tab)');
    expect(label.startsWith(DESK_COPY.screen.latest)).toBe(true);
  });

  it('the fallback label starts with the visible fallback text', () => {
    expect(DESK_COPY.screen.pastLabel.startsWith(DESK_COPY.screen.past)).toBe(true);
    expect(DESK_COPY.screen.pastLabel).toMatch(/\(opens in a new tab\)$/);
  });
});

describe('renderScreen', () => {
  it('loading: static noise and an sr-only message, link to past broadcasts', () => {
    const p = parts();
    renderScreen(doc, p, { state: 'loading' });
    expect(p.screen.attrs.get('data-state')).toBe('loading');
    expect(p.link.attrs.get('href')).toBe(PAST_BROADCASTS_URL);
    expect(p.body.all().some((c) => c.className === 'desk-static')).toBe(true);
    expect(p.body.text()).toContain('Loading the latest broadcast');
  });

  it('vod: thumbnail, play mark, neutral label, date and duration; never the raw title', () => {
    const p = parts();
    const v = parseLatestVod(envelope([vod()]))!;
    renderScreen(doc, p, { state: 'vod', vod: v }, 'UTC');
    expect(p.screen.attrs.get('data-state')).toBe('vod');
    expect(p.link.attrs.get('href')).toBe('https://www.twitch.tv/videos/2001');
    const img = p.body.all().find((c) => c.tag === 'img')!;
    expect(img.attrs.get('src')).toBe('https://static-cdn.jtvnw.net/cf_vods/abc/thumb-640x360.jpg');
    expect(img.attrs.get('alt')).toBe('Latest The Last Safe broadcast on Twitch');
    expect(p.body.all().some((c) => c.className === 'desk-vod-play')).toBe(true);
    const text = p.body.text();
    expect(text).toContain('Latest broadcast');
    expect(text).toContain('20 Nov 2026');
    expect(text).toContain('3h 12m');
    expect(text).not.toContain('Team Alpha');
  });

  it('vod without a thumbnail shows the partner mark instead', () => {
    const p = parts();
    const v = parseLatestVod(envelope([vod({ thumbnail: null })]))!;
    renderScreen(doc, p, { state: 'vod', vod: v }, 'UTC');
    const img = p.body.all().find((c) => c.tag === 'img')!;
    expect(img.attrs.get('src')).toBe('/media/brand/tls-mark.svg');
  });

  it('fallback: TLS mark + past broadcasts link', () => {
    const p = parts();
    renderScreen(doc, p, { state: 'fallback' });
    expect(p.screen.attrs.get('data-state')).toBe('fallback');
    expect(p.link.attrs.get('href')).toBe(PAST_BROADCASTS_URL);
    expect(p.body.text()).toBe('Past broadcasts on Twitch');
    expect(p.body.all().find((c) => c.tag === 'img')?.attrs.get('alt')).toBe('');
  });
});

describe('renderScreen play', () => {
  it('replays the strip on the monitor over the card, link and label still the VOD; vod state clears it', () => {
    const p = parts();
    const v = parseLatestVod(envelope([vod({ preview: STRIP })]))!;
    renderScreen(doc, p, { state: 'play', vod: { ...v, preview: STRIP } }, 'UTC');
    expect(p.screen.attrs.get('data-state')).toBe('play');
    expect(p.link.attrs.get('href')).toBe('https://www.twitch.tv/videos/2001');
    const strip = p.player.all().find((n) => n.className === 'desk-replay-strip');
    expect(strip?.attrs.get('src')).toBe(STRIP);
    expect(strip?.attrs.get('alt')).toBe('');
    expect(strip?.attrs.get('referrerpolicy')).toBe('no-referrer');
    expect(p.player.children[0]?.attrs.get('aria-hidden')).toBe('true');
    expect(p.body.text()).not.toContain('Team Alpha');
    renderScreen(doc, p, { state: 'vod', vod: v }, 'UTC');
    expect(p.player.children).toHaveLength(0);
    renderScreen(doc, p, { state: 'play', vod: { ...v, preview: STRIP } }, 'UTC');
    renderScreen(doc, p, { state: 'fallback' });
    expect(p.player.children).toHaveLength(0);
  });
});

describe('loadLatestVod', () => {
  const respond = (body: unknown, ok = true): typeof fetch =>
    vi.fn(async () => ({ ok, json: async () => body }) as Response) as unknown as typeof fetch;

  it('fetches /api/vods and returns the latest valid VOD', async () => {
    const f = respond(envelope([vod()]));
    const v = await loadLatestVod(f);
    expect(v?.url).toBe('https://www.twitch.tv/videos/2001');
    expect(f).toHaveBeenCalledWith('/api/vods', expect.objectContaining({ headers: { Accept: 'application/json' } }));
  });

  it('returns null on HTTP errors, network errors and bad JSON', async () => {
    expect(await loadLatestVod(respond(envelope([vod()]), false))).toBeNull();
    expect(await loadLatestVod(vi.fn(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch)).toBeNull();
    const badJson = vi.fn(async () => ({ ok: true, json: async () => Promise.reject(new SyntaxError('x')) }));
    expect(await loadLatestVod(badJson as unknown as typeof fetch)).toBeNull();
  });

  it('aborts after the timeout', async () => {
    const hang = vi.fn(
      (_u: string, init: RequestInit) =>
        new Promise((_r, reject) => init.signal?.addEventListener('abort', () => reject(new Error('aborted')))),
    );
    expect(await loadLatestVod(hang as unknown as typeof fetch, 5)).toBeNull();
  });
});
