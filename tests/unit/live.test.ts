import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLive,
  channelList,
  emptyLive,
  parseDuration,
  resetTokenCache,
  str,
  vodThumbnail,
} from '../../src/lib/live';

type Handler = (url: string, init?: RequestInit) => unknown;
const json = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });

const ENV = { TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 'secret', TWITCH_CHANNELS: 'thelastsafe' };
const TOKEN = { access_token: 'tok', expires_in: 3600 };
const USERS = { data: [{ id: '42', login: 'TheLastSafe' }] };
const VIDEOS = {
  data: [
    { id: '777', title: '  Old  show ', created_at: '2026-11-20T10:00:00Z', duration: '1h2m3s',
      thumbnail_url: 'https://static-cdn.jtvnw.net/x/%{width}x%{height}.jpg' },
  ],
};

function mockFetch(overrides: Record<string, Handler> = {}) {
  const calls: string[] = [];
  const f = vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    for (const [frag, h] of Object.entries(overrides)) {
      if (url.includes(frag)) {
        const r = h(url, init);
        if (r instanceof Error) throw r;
        return r;
      }
    }
    if (url.includes('oauth2/token')) return json(TOKEN);
    if (url.includes('helix/users')) return json(USERS);
    if (url.includes('helix/streams')) return json({ data: [] });
    if (url.includes('helix/videos')) return json(VIDEOS);
    if (url.includes('wzlabs')) return json({ tournaments: [] });
    throw new Error('unexpected ' + url);
  });
  vi.stubGlobal('fetch', f);
  return { f, calls };
}

beforeEach(() => resetTokenCache());
afterEach(() => vi.unstubAllGlobals());

describe('channelList', () => {
  it('defaults to thelastsafe', () => {
    expect(channelList({})).toEqual(['thelastsafe']);
    expect(channelList({ TWITCH_CHANNELS: '  ' })).toEqual(['thelastsafe']);
  });
  it('parses, lowercases, dedupes and drops invalid logins', () => {
    expect(channelList({ TWITCH_CHANNELS: 'Foo, bar,foo, ba-d,a b,<x>, ok_1' })).toEqual(['foo', 'bar', 'ok_1']);
  });
  it('caps at 10', () => {
    const many = Array.from({ length: 15 }, (_, i) => `ch${i}`).join(',');
    expect(channelList({ TWITCH_CHANNELS: many })).toHaveLength(10);
  });
  it('falls back to the default when nothing is valid', () => {
    expect(channelList({ TWITCH_CHANNELS: '!!!,???' })).toEqual(['thelastsafe']);
  });
});

describe('helpers', () => {
  it('str trims, collapses and caps; rejects non-strings', () => {
    expect(str('  a   b ')).toBe('a b');
    expect(str('x'.repeat(500), 10)).toHaveLength(10);
    expect(str(5)).toBeNull();
    expect(str('   ')).toBeNull();
  });
  it('parseDuration', () => {
    expect(parseDuration('1h2m3s')).toBe(3723);
    expect(parseDuration('45m')).toBe(2700);
    expect(parseDuration('bad')).toBeNull();
    expect(parseDuration(5)).toBeNull();
    expect(parseDuration('')).toBeNull();
  });
  it('vodThumbnail only accepts https on the Twitch CDN', () => {
    expect(vodThumbnail('https://x.jtvnw.net/a/%{width}x%{height}.jpg')).toBe('https://x.jtvnw.net/a/1280x720.jpg');
    expect(vodThumbnail('http://x.jtvnw.net/a.jpg')).toBeNull();
    expect(vodThumbnail('https://evil.example/a.jpg')).toBeNull();
    expect(vodThumbnail('https://x.jtvnw.net/_404/a.jpg')).toBeNull();
    expect(vodThumbnail('not a url')).toBeNull();
    expect(vodThumbnail('')).toBeNull();
    expect(vodThumbnail(3)).toBeNull();
  });
  it('emptyLive is empty', () => {
    const e = emptyLive();
    expect(e.channels).toEqual([]);
    expect(e.tournaments).toEqual({ upcoming: [], past: [] });
  });
});

describe('degraded flag', () => {
  it('is true when WZLabs fails and no channel could be read', async () => {
    mockFetch({ wzlabs: () => json({}, false) });
    expect((await buildLive({})).degraded).toBe(true);
    expect((await buildLive(ENV)).degraded).toBe(false);
  });
  it('is true when every source fails, false when one answers', async () => {
    mockFetch({ 'oauth2/token': () => new Error('x'), wzlabs: () => new Error('y') });
    expect((await buildLive(ENV)).degraded).toBe(true);
    mockFetch({ 'oauth2/token': () => new Error('x') });
    expect((await buildLive(ENV)).degraded).toBe(false);
  });
});

describe('buildLive', () => {
  it('reports a live channel', async () => {
    mockFetch({
      'helix/streams': () => json({ data: [{ user_login: 'thelastsafe', type: 'live', title: ' Big  stream ', viewer_count: 12, started_at: '2026-11-25T11:00:00Z' }] }),
    });
    const r = await buildLive(ENV);
    expect(r.channels[0]).toMatchObject({ name: 'thelastsafe', live: true, title: 'Big stream', viewers: 12 });
  });

  it('reports an offline channel with its last VOD', async () => {
    mockFetch();
    const r = await buildLive(ENV);
    expect(r.channels[0]).toMatchObject({ live: false, title: null, viewers: null });
    expect(r.channels[0]?.lastVod).toEqual({
      id: '777',
      title: 'Old show',
      date: '2026-11-20T10:00:00Z',
      duration: 3723,
      thumbnail: 'https://static-cdn.jtvnw.net/x/1280x720.jpg',
    });
  });

  it('skips the archive that belongs to the running broadcast', async () => {
    mockFetch({
      'helix/streams': () => json({ data: [{ user_login: 'thelastsafe', type: 'live', started_at: '2026-11-20T10:00:00Z' }] }),
    });
    const r = await buildLive(ENV);
    expect(r.channels[0]?.live).toBe(true);
    expect(r.channels[0]?.lastVod).toBeNull();
  });

  it('returns live: null channels when Twitch is down, without throwing', async () => {
    mockFetch({ 'oauth2/token': () => new Error('network') });
    const r = await buildLive(ENV);
    expect(r.channels).toEqual([{ name: 'thelastsafe', live: null, title: null, viewers: null, lastVod: null }]);
  });

  it('keeps Twitch data when WZLabs is down', async () => {
    mockFetch({ wzlabs: () => json({}, false) });
    const r = await buildLive(ENV);
    expect(r.channels[0]?.live).toBe(false);
    expect(r.tournaments).toEqual({ upcoming: [], past: [] });
  });

  it('keeps tournaments when Twitch is down', async () => {
    mockFetch({
      'helix/users': () => json({}, false),
      wzlabs: () => json({ tournaments: [{ slug: 'x', title: 'Beru Cup', startAtUtc: '2999-01-01T00:00:00Z' }, { slug: 'old', title: 'Beru Old', startAtUtc: '2020-01-01T00:00:00Z', winner: 'A' }] }),
    });
    const r = await buildLive(ENV);
    expect(r.channels[0]?.live).toBeNull();
    expect(r.tournaments.upcoming.map((t) => t.slug)).toEqual(['x']);
    expect(r.tournaments.past.map((t) => t.slug)).toEqual(['old']);
  });

  it('orders live events first in upcoming', async () => {
    const start = new Date(Date.now() - 3600_000).toISOString();
    mockFetch({
      wzlabs: () => json({ tournaments: [{ slug: 'later', title: 'Beru L', startAtUtc: '2999-01-01T00:00:00Z' }, { slug: 'now', title: 'Beru N', startAtUtc: start }] }),
    });
    const r = await buildLive(ENV);
    expect(r.tournaments.upcoming.map((t) => t.slug)).toEqual(['now', 'later']);
  });

  it('survives malformed JSON and wrong types', async () => {
    mockFetch({
      'oauth2/token': () => json('nope'),
    });
    expect((await buildLive(ENV)).channels[0]?.live).toBeNull();
    resetTokenCache();
    mockFetch({
      'helix/users': () => json({ data: 'x' }),
      'helix/streams': () => json(null),
      wzlabs: () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } }),
    });
    const r = await buildLive(ENV);
    expect(r.channels[0]?.live).toBeNull();
    expect(r.tournaments.upcoming).toEqual([]);
  });

  it('validates stream and video fields at the boundary', async () => {
    mockFetch({
      'helix/users': () => json({ data: [{ id: 'abc', login: 'x' }, 5, { id: '42', login: 'thelastsafe' }] }),
      'helix/streams': () => json({ data: [null, { user_login: 'thelastsafe', type: 'live', title: 'T'.repeat(999), viewer_count: 'many' }] }),
      'helix/videos': () => json({ data: [{ id: 5 }, { id: 'x1' }, null] }),
    });
    const c = (await buildLive(ENV)).channels[0];
    expect(c?.title).toHaveLength(200);
    expect(c?.viewers).toBeNull();
    expect(c?.lastVod).toBeNull();
  });

  it('keeps the channel when the VOD call fails', async () => {
    mockFetch({ 'helix/videos': () => new Error('boom') });
    const c = (await buildLive(ENV)).channels[0];
    expect(c?.live).toBe(false);
    expect(c?.lastVod).toBeNull();
  });

  it('does a channel Twitch does not know come back null', async () => {
    mockFetch({ 'helix/users': () => json({ data: [] }) });
    expect((await buildLive(ENV)).channels[0]).toMatchObject({ live: null, lastVod: null });
  });

  it('returns live: null with no error and no Twitch calls when keys are missing', async () => {
    const { calls } = mockFetch();
    const r = await buildLive({ TWITCH_CHANNELS: 'a1b,c2d' });
    expect(r.channels.map((c) => [c.name, c.live])).toEqual([['a1b', null], ['c2d', null]]);
    expect(calls.some((u) => u.includes('twitch.tv'))).toBe(false);
    await expect(buildLive()).resolves.toBeTruthy();
  });

  it('caches the token and refreshes it inside the safety margin', async () => {
    const { calls } = mockFetch();
    await buildLive(ENV);
    await buildLive(ENV);
    expect(calls.filter((u) => u.includes('oauth2/token'))).toHaveLength(1);
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 3600_000 - 30_000); // inside the 60 s margin
    await buildLive(ENV);
    vi.useRealTimers();
    expect(calls.filter((u) => u.includes('oauth2/token'))).toHaveLength(2);
  });

  it('uses a default ttl when expires_in is missing, sends timeouts, and never leaks secrets', async () => {
    const { f } = mockFetch({ 'oauth2/token': () => json({ access_token: 'tok' }) });
    const r = await buildLive(ENV);
    expect(JSON.stringify(r)).not.toMatch(/secret|tok/);
    for (const call of f.mock.calls) expect(call[1]?.signal).toBeInstanceOf(AbortSignal);
  });
});
