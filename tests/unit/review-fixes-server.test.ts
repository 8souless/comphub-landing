// Server-side review fixes: one shared token request (M4), coalesced VOD loads and a post-load cache stamp (M4/M5),
// greedy one-to-one VOD assignment from the env channel list (M6), the process guard (M7) and the timed signal (H2).
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tournament, TournamentsResult } from '../../src/lib/live-types';
import { appToken, invalidateAppToken, resetTokenCache } from '../../src/lib/live';
import { pickEnv, processEnv } from '../../src/lib/server-env';
import { timedSignal } from '../../src/lib/timed-signal';
import { assignVods, attachPastVods, buildTournamentsWithVods } from '../../src/lib/tournaments-vods';
import { GQL_URL, fetchVods, matchVod, resetVodsCache, vodDelta, type Vod } from '../../src/lib/twitch-vods';

const GQL_OK: unknown = JSON.parse(readFileSync(new URL('../fixtures/twitch/gql-videos-ok.json', import.meta.url), 'utf8'));
const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const fmt = { teamSize: 3, games: 6, mode: 'placement' as const, targetScore: null };
const event = (slug: string, date: string, o: Partial<Tournament> = {}): Tournament => ({
  slug, name: `Cup ${slug}`, date, host: 'TLS', status: 'finished', format: fmt, stream: 'thelastsafe',
  url: `https://wzlabs.it/tournament/${slug}`, leaderboard: null, ...o,
});
const vod = (id: string, createdAt: string): Vod => ({
  id, title: `VOD ${id}`, createdAt, durationSec: 100, thumbnail: null, preview: null, url: `https://www.twitch.tv/videos/${id}`, login: 'thelastsafe',
});
const result = (past: Tournament[]): TournamentsResult => ({ status: 'ok', upcoming: [], past, updatedAt: 'u' });

beforeEach(() => {
  resetTokenCache();
  resetVodsCache();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('timedSignal (no AbortSignal.any / AbortSignal.timeout needed)', () => {
  it('aborts on its timer', async () => {
    const t = timedSignal(5);
    await new Promise((r) => setTimeout(r, 20));
    expect(t.signal.aborted).toBe(true);
    t.dispose();
  });

  it('follows an outer signal, including one already aborted, and dispose stops the timer', async () => {
    const outer = new AbortController();
    const t = timedSignal(10_000, outer.signal);
    expect(t.signal.aborted).toBe(false);
    outer.abort();
    expect(t.signal.aborted).toBe(true);
    const pre = new AbortController();
    pre.abort();
    expect(timedSignal(10_000, pre.signal).signal.aborted).toBe(true);
    const quiet = timedSignal(5);
    quiet.dispose();
    await new Promise((r) => setTimeout(r, 20));
    expect(quiet.signal.aborted).toBe(false);
  });

  it('works when AbortSignal.any and AbortSignal.timeout are missing (old Safari / Chrome)', () => {
    vi.stubGlobal('AbortSignal', Object.assign(function AbortSignalStub() {}, { prototype: AbortSignal.prototype }));
    const outer = new AbortController();
    const t = timedSignal(1000, outer.signal);
    outer.abort();
    expect(t.signal.aborted).toBe(true);
    t.dispose();
  });
});

describe('appToken coalescing', () => {
  it('concurrent misses share one token request', async () => {
    let release: (r: Response) => void = () => undefined;
    const f = vi.fn(() => new Promise<Response>((r) => (release = r)));
    vi.stubGlobal('fetch', f);
    const a = appToken('id', 'secret');
    const b = appToken('id', 'secret');
    expect(f).toHaveBeenCalledTimes(1);
    release(json({ access_token: 'tok', expires_in: 3600 }));
    expect(await a).toBe('tok');
    expect(await b).toBe('tok');
    expect(await appToken('id', 'secret')).toBe('tok'); // cached now
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('a failed request is not cached and the next call retries', async () => {
    const f = vi.fn().mockResolvedValueOnce(json({}, 500)).mockResolvedValueOnce(json({ access_token: 'two' }));
    vi.stubGlobal('fetch', f);
    await expect(appToken('id', 'secret')).rejects.toThrow();
    expect(await appToken('id', 'secret')).toBe('two');
    invalidateAppToken();
    expect(f).toHaveBeenCalledTimes(2);
  });
});

describe('fetchVods coalescing and cache stamp', () => {
  it('concurrent calls for one login make one upstream read', async () => {
    const f = vi.fn(async () => json(GQL_OK));
    vi.stubGlobal('fetch', f);
    const [a, b] = await Promise.all([fetchVods('thelastsafe'), fetchVods('TheLastSafe')]);
    expect(f).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);
    expect(a).not.toBe(b); // each caller gets its own copy
  });

  it('stamps the cache when the load finished, not when it started', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const t0 = Date.parse('2026-11-26T12:00:00Z');
    vi.setSystemTime(t0);
    const f = vi.fn(async () => {
      vi.setSystemTime(t0 + 9 * 60_000); // a very slow read: 9 minutes
      return json(GQL_OK);
    });
    vi.stubGlobal('fetch', f);
    await fetchVods('thelastsafe');
    vi.setSystemTime(t0 + 15 * 60_000); // 6 min after the load ended, 15 after it started
    await fetchVods('thelastsafe');
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('vodDelta / matchVod', () => {
  it('measures inside the -2 h / +8 h window only', () => {
    const start = '2026-11-25T19:00:00.000Z';
    expect(vodDelta(start, vod('1', '2026-11-25T19:30:00Z'))).toBe(30 * 60_000);
    expect(vodDelta(start, vod('1', '2026-11-25T16:00:00Z'))).toBeNull();
    expect(vodDelta(null, vod('1', '2026-11-25T19:30:00Z'))).toBeNull();
    expect(vodDelta(start, vod('1', 'nope'))).toBeNull();
    expect(matchVod(start, [vod('a', '2026-11-25T21:00:00Z'), vod('b', '2026-11-25T18:50:00Z')])?.id).toBe('b');
  });
});

describe('assignVods (greedy, one VOD per event)', () => {
  it('never attaches one VOD to two events; the closer event wins it and the other takes the next free one', () => {
    // Two events 3 h apart; VOD x starts 10 min after event B and 3 h 10 min after event A.
    const a = event('a', '2026-11-25T16:00:00.000Z');
    const b = event('b', '2026-11-25T19:00:00.000Z');
    const x = vod('x', '2026-11-25T19:10:00Z');
    const y = vod('y', '2026-11-25T16:30:00Z');
    const out = attachPastVods(result([a, b]), [x, y]);
    expect(out.past[0]?.vod?.url).toBe(y.url);
    expect(out.past[1]?.vod?.url).toBe(x.url);
  });

  it('leaves the farther event without a VOD when only one archive fits both', () => {
    const a = event('a', '2026-11-25T16:00:00.000Z');
    const b = event('b', '2026-11-25T19:00:00.000Z');
    const only = vod('x', '2026-11-25T19:10:00Z');
    const map = assignVods([a, b], [only]);
    expect(map.get(1)?.id).toBe('x');
    expect(map.has(0)).toBe(false);
    expect(attachPastVods(result([a, b]), [only]).past[0]?.vod).toBeNull();
  });

  it('skips events without a host or not finished', () => {
    const map = assignVods([event('a', '2026-11-25T19:00:00Z', { host: null })], [vod('x', '2026-11-25T19:10:00Z')]);
    expect(map.size).toBe(0);
  });
});

describe('buildTournamentsWithVods uses TWITCH_CHANNELS', () => {
  const now = Date.parse('2026-11-26T12:00:00Z');
  const wz = {
    tournaments: [{ slug: 'bnl-2', title: 'Beru Nation League', host: 'BERU', startAtUtc: '2026-11-25T19:00:00Z', teamSize: 3, totalGames: 6 }],
  };

  it('reads every configured channel', async () => {
    const logins: string[] = [];
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
      if (String(u) !== GQL_URL) return json(wz);
      logins.push(JSON.parse(String(init?.body)).variables.channelOwnerLogin);
      return json(GQL_OK);
    });
    const r = await buildTournamentsWithVods({ TWITCH_CHANNELS: 'thelastsafe, beru_tv' }, now);
    expect(logins.sort()).toEqual(['beru_tv', 'thelastsafe']);
    expect(r.past[0]?.vod?.url).toMatch(/^https:\/\/www\.twitch\.tv\/videos\/\d+$/);
  });

  it('defaults to thelastsafe', async () => {
    const logins: string[] = [];
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
      if (String(u) !== GQL_URL) return json(wz);
      logins.push(JSON.parse(String(init?.body)).variables.channelOwnerLogin);
      return json(GQL_OK);
    });
    await buildTournamentsWithVods({}, now);
    expect(logins).toEqual(['thelastsafe']);
  });
});

describe('pickEnv without a Node process global', () => {
  it('reads nothing (and does not throw) from a runtime without process', () => {
    expect(processEnv({})).toEqual({});
    expect(processEnv({ process: {} })).toEqual({});
    expect(processEnv({ process: { env: { A: '1' } } })).toEqual({ A: '1' });
  });
  it('still picks only the named variables', () => {
    expect(Object.keys(pickEnv(['TWITCH_CHANNELS']))).toEqual(['TWITCH_CHANNELS']);
  });
});
