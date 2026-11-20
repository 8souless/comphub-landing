import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLive,
  channelList,
  mapTournament,
  parseDuration,
  pickLastVod,
  resetTokenCache,
  vodThumbnail,
} from '../src/lib/live';
import { GET } from '../src/pages/api/live';

const NOW = Date.parse('2026-11-20T12:00:00Z');
const HOUR = 3600_000;

type Handler = (url: string, init?: RequestInit) => unknown;

/** Stubs global fetch: each handler gets the URL and returns a JSON body (or throws / returns a Response). */
function stubFetch(routes: Record<string, Handler>) {
  const calls: string[] = [];
  const fn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    const key = Object.keys(routes).find((k) => url.startsWith(k));
    if (!key) return new Response('not found', { status: 404 });
    const body = routes[key]!(url, init);
    return body instanceof Response ? body : Response.json(body);
  });
  vi.stubGlobal('fetch', fn);
  return calls;
}

const wzList = (tournaments: unknown[]) => ({ tournaments });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  resetTokenCache();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('channelList', () => {
  it('defaults to thelastsafe', () => {
    expect(channelList({})).toEqual(['thelastsafe']);
  });

  it('lowercases, trims, drops invalid logins and duplicates, caps at 10', () => {
    const many = Array.from({ length: 12 }, (_, i) => `chan_${i}`).join(',');
    expect(channelList({ TWITCH_CHANNELS: ' Foo_1 ,foo_1,a,bad-name,' })).toEqual(['foo_1']);
    expect(channelList({ TWITCH_CHANNELS: many })).toHaveLength(10);
  });
});

describe('mapTournament', () => {
  it('rejects unsafe slugs', () => {
    expect(mapTournament({ slug: '../x' }, null, {}, NOW)).toBeNull();
    expect(mapTournament({}, null, {}, NOW)).toBeNull();
  });

  it('marks future events upcoming with no top teams', () => {
    const t = mapTournament(
      { slug: 'cup-1', title: '  Big   Cup ', startAtUtc: new Date(NOW + HOUR).toISOString(), host: 'TLS' },
      null,
      {},
      NOW,
    );
    expect(t).toMatchObject({
      slug: 'cup-1',
      name: 'Big Cup',
      status: 'upcoming',
      topTeams: [],
      host: 'TLS',
      url: 'https://wzlabs.it/tournament/cup-1',
    });
    expect(t?.prize).toBeUndefined();
  });

  it('marks a started event without a winner live inside the 6 h window, finished after it', () => {
    const live = mapTournament({ slug: 'a', startAtUtc: new Date(NOW - HOUR).toISOString() }, null, {}, NOW);
    const done = mapTournament({ slug: 'b', startAtUtc: new Date(NOW - 7 * HOUR).toISOString() }, null, {}, NOW);
    expect(live?.status).toBe('live');
    expect(done?.status).toBe('finished');
  });

  it('builds top 3 from raw rows, rounding to one decimal', () => {
    const rows = [
      { teamName: 'A', rounds: [{ total: 10.04 }, { total: 5, extraScore: 1 }] },
      { displayTeamName: 'B', rounds: [{ total: 30 }] },
      { teamName: 'C', rounds: [{ total: 1 }] },
      { teamName: 'D', rounds: [{ total: 0.5 }] },
      { teamName: 'Zero', rounds: [{ total: 0 }] },
    ];
    const t = mapTournament(
      { slug: 's', winner: 'B', startAtUtc: new Date(NOW - 2 * HOUR).toISOString(), data: { rows } },
      null,
      {},
      NOW,
    );
    expect(t?.status).toBe('finished');
    expect(t?.topTeams).toEqual([
      { place: 1, team: 'B', score: 30 },
      { place: 2, team: 'A', score: 16 },
      { place: 3, team: 'C', score: 1 },
    ]);
  });

  it('prefers the WZLabs recap when it covers the same slug', () => {
    const recap = { slug: 's', topTeams: [{ teamName: 'R', totalScore: 42.26 }] };
    const t = mapTournament({ slug: 's', winner: 'R', startAtUtc: '2026-01-01T00:00:00Z' }, recap, {}, NOW);
    expect(t?.topTeams).toEqual([{ place: 1, team: 'R', score: 42.3 }]);
  });

  it('only extracts real Twitch logins from streamUrl', () => {
    const at = (streamUrl: string) => mapTournament({ slug: 'x', streamUrl }, null, {}, NOW)?.stream;
    expect(at('https://www.twitch.tv/TheLastSafe/')).toBe('thelastsafe');
    expect(at('https://twitch.tv/..')).toBeNull();
    expect(at('https://example.com/thelastsafe')).toBeNull();
  });

  it('attaches prizes only for freeEntry events, sanitising currency and split', () => {
    const prizes = {
      paid: { prizePool: 100, freeEntry: false },
      free: {
        prizePool: 500,
        currency: 'usd',
        freeEntry: true,
        split: [{ place: 2, amount: 150 }, { place: 1, amount: 300 }, { place: 0, amount: 1 }, { place: 3 }],
      },
    };
    expect(mapTournament({ slug: 'paid' }, null, prizes, NOW)?.prize).toBeUndefined();
    expect(mapTournament({ slug: 'free' }, null, prizes, NOW)?.prize).toEqual({
      prizePool: 500,
      currency: 'EUR',
      freeEntry: true,
      split: [
        { place: 1, amount: 300 },
        { place: 2, amount: 150 },
      ],
    });
  });
});

describe('parseDuration', () => {
  it('reads Twitch duration strings into seconds', () => {
    expect(parseDuration('3h2m1s')).toBe(10921);
    expect(parseDuration('45m')).toBe(2700);
    expect(parseDuration(' 12s ')).toBe(12);
    expect(parseDuration('1h')).toBe(3600);
  });

  it('returns null for empty, zero or malformed values', () => {
    for (const v of ['', '0s', 'abc', '1h2x', '-5m', 3600, null, undefined])
      expect(parseDuration(v), String(v)).toBeNull();
  });
});

describe('vodThumbnail', () => {
  const tpl = 'https://static-cdn.jtvnw.net/cf_vods/abc/123/thumb/thumb0-%{width}x%{height}.jpg';

  it('fills the size template on the Twitch CDN', () => {
    expect(vodThumbnail(tpl)).toBe('https://static-cdn.jtvnw.net/cf_vods/abc/123/thumb/thumb0-1280x720.jpg');
  });

  it('rejects processing placeholders, other hosts, plain http and junk', () => {
    expect(vodThumbnail('https://vod-secure.twitch.tv/_404/404_processing_%{width}x%{height}.png')).toBeNull();
    expect(vodThumbnail('https://static-cdn.jtvnw.net/_404/404_processing_%{width}x%{height}.png')).toBeNull();
    expect(vodThumbnail('https://evil.example/thumb-%{width}x%{height}.jpg')).toBeNull();
    expect(vodThumbnail('https://jtvnw.net.evil.example/x.jpg')).toBeNull();
    expect(vodThumbnail('http://static-cdn.jtvnw.net/x.jpg')).toBeNull();
    expect(vodThumbnail('javascript:alert(1)')).toBeNull();
    expect(vodThumbnail('')).toBeNull();
    expect(vodThumbnail(42)).toBeNull();
  });
});

describe('pickLastVod', () => {
  const running = { id: '200', created_at: '2026-11-20T10:00:05Z' };
  const previous = { id: '100', created_at: '2026-11-18T19:00:00Z' };

  it('takes the newest archive when the channel is offline', () => {
    expect(pickLastVod([running, previous], undefined)).toBe(running);
  });

  it('skips the archive of the broadcast running now', () => {
    expect(pickLastVod([running, previous], '2026-11-20T10:00:00Z')).toBe(previous);
  });

  it('keeps an older archive when the live broadcast is not being saved', () => {
    expect(pickLastVod([previous], '2026-11-20T10:00:00Z')).toBe(previous);
  });

  it('skips ids that are not digits and returns null when nothing is left', () => {
    expect(pickLastVod([{ id: 'x' }, previous], undefined)).toBe(previous);
    expect(pickLastVod([running], '2026-11-20T10:00:00Z')).toBeNull();
    expect(pickLastVod([], undefined)).toBeNull();
  });
});

describe('buildLive', () => {
  it('returns blank channels without Twitch keys and never calls Twitch', async () => {
    const calls = stubFetch({
      'https://wzlabs.it/api/tournament/virtualize': () => wzList([]),
      'https://wzlabs.it/api/tournament/recap': () => ({}),
    });
    const out = await buildLive({ TWITCH_CHANNELS: 'thelastsafe,other_one' }, {});
    expect(out.channels).toEqual([
      { name: 'thelastsafe', live: null, title: null, viewers: null, lastVod: null },
      { name: 'other_one', live: null, title: null, viewers: null, lastVod: null },
    ]);
    expect(out.tournaments).toEqual({ upcoming: [], past: [] });
    expect(calls.some((u) => u.includes('twitch.tv'))).toBe(false);
    expect(typeof out.updatedAt).toBe('string');
  });

  it('shapes Twitch live status and last VOD with keys', async () => {
    stubFetch({
      'https://id.twitch.tv/oauth2/token': () => ({ access_token: 'tok', expires_in: 3600 }),
      'https://api.twitch.tv/helix/users': () => ({
        data: [
          { id: '1', login: 'thelastsafe' },
          { id: '2', login: 'quiet_one' },
        ],
      }),
      'https://api.twitch.tv/helix/streams': () => ({
        data: [{ user_login: 'TheLastSafe', type: 'live', title: ' Finals  night ', viewer_count: 321 }],
      }),
      'https://api.twitch.tv/helix/videos?user_id=1': () => ({
        data: [{ id: '111', title: 'Old', created_at: '2026-11-01T00:00:00Z' }],
      }),
      'https://api.twitch.tv/helix/videos?user_id=2': () => ({ data: [{ id: 'not-digits' }] }),
      'https://wzlabs.it': () => {
        throw new Error('down');
      },
    });
    const out = await buildLive(
      { TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 'secret', TWITCH_CHANNELS: 'thelastsafe,quiet_one,missing_one' },
      {},
    );
    expect(out.channels).toEqual([
      {
        name: 'thelastsafe',
        live: true,
        title: 'Finals night',
        viewers: 321,
        lastVod: { id: '111', title: 'Old', date: '2026-11-01T00:00:00Z', duration: null, thumbnail: null },
      },
      { name: 'quiet_one', live: false, title: null, viewers: null, lastVod: null },
      { name: 'missing_one', live: null, title: null, viewers: null, lastVod: null },
    ]);
    expect(out.tournaments).toEqual({ upcoming: [], past: [] });
  });

  it('returns duration and thumbnail of the last finished broadcast, skipping the live one', async () => {
    const calls = stubFetch({
      'https://id.twitch.tv/oauth2/token': () => ({ access_token: 'tok', expires_in: 3600 }),
      'https://api.twitch.tv/helix/users': () => ({ data: [{ id: '1', login: 'thelastsafe' }] }),
      'https://api.twitch.tv/helix/streams': () => ({
        data: [{ user_login: 'thelastsafe', type: 'live', title: 'Now', started_at: '2026-11-20T10:00:00Z' }],
      }),
      'https://api.twitch.tv/helix/videos': () => ({
        data: [
          {
            id: '222',
            title: 'Running',
            created_at: '2026-11-20T10:00:03Z',
            duration: '2h',
            thumbnail_url: 'https://vod-secure.twitch.tv/_404/404_processing_%{width}x%{height}.png',
          },
          {
            id: '111',
            title: 'Cup final',
            created_at: '2026-11-18T19:00:00Z',
            duration: '3h12m40s',
            thumbnail_url: 'https://static-cdn.jtvnw.net/cf_vods/a/b/thumb/thumb0-%{width}x%{height}.jpg',
          },
        ],
      }),
      'https://wzlabs.it': () => wzList([]),
    });
    const out = await buildLive({ TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 's' }, {});
    expect(out.channels[0]?.live).toBe(true);
    expect(out.channels[0]?.lastVod).toEqual({
      id: '111',
      title: 'Cup final',
      date: '2026-11-18T19:00:00Z',
      duration: 11560,
      thumbnail: 'https://static-cdn.jtvnw.net/cf_vods/a/b/thumb/thumb0-1280x720.jpg',
    });
    expect(calls.find((u) => u.includes('/helix/videos'))).toContain('first=2');
  });

  it('falls back to blank channels when Twitch fails', async () => {
    stubFetch({
      'https://id.twitch.tv/oauth2/token': () => new Response('nope', { status: 401 }),
      'https://wzlabs.it': () => wzList([]),
    });
    const out = await buildLive({ TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 's' }, {});
    expect(out.channels).toEqual([{ name: 'thelastsafe', live: null, title: null, viewers: null, lastVod: null }]);
  });

  it('groups, orders and limits tournaments; skips private ones; prize events first', async () => {
    const at = (h: number) => new Date(NOW + h * HOUR).toISOString();
    const list = [
      { slug: 'private', isPrivate: true, startAtUtc: at(5) },
      { slug: 'up-late', startAtUtc: at(48) },
      { slug: 'up-soon', startAtUtc: at(2) },
      { slug: 'live-now', startAtUtc: at(-1) },
      ...Array.from({ length: 8 }, (_, i) => ({ slug: `old-${i}`, winner: 'W', startAtUtc: at(-24 * (i + 1)) })),
    ];
    stubFetch({
      'https://wzlabs.it/api/tournament/virtualize': () => wzList(list),
      'https://wzlabs.it/api/tournament/recap': () => ({ latest: null }),
    });
    const out = await buildLive({}, { 'old-5': { prizePool: 50, freeEntry: true } });
    expect(out.tournaments.upcoming.map((t) => t.slug)).toEqual(['live-now', 'up-soon', 'up-late']);
    expect(out.tournaments.past.map((t) => t.slug)).toEqual(['old-5', 'old-0', 'old-1', 'old-2', 'old-3', 'old-4']);
  });

  it('ignores a malformed prizes file', async () => {
    stubFetch({ 'https://wzlabs.it': () => wzList([{ slug: 'x', startAtUtc: '2027-01-01T00:00:00Z' }]) });
    const out = await buildLive({}, ['not', 'an', 'object']);
    expect(out.tournaments.upcoming[0]?.prize).toBeUndefined();
  });
});

describe('GET /api/live', () => {
  it('responds 200 JSON with the edge cache header', async () => {
    stubFetch({ 'https://wzlabs.it': () => wzList([]) });
    const res = await GET({} as Parameters<typeof GET>[0]);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('s-maxage=60, stale-while-revalidate=300');
    const body = await res.json();
    expect(Object.keys(body).sort()).toEqual(['channels', 'tournaments', 'updatedAt']);
  });
});
