import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLive,
  channelList,
  circuitOf,
  mapTournament,
  normaliseHost,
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
    expect(mapTournament({ host: 'TLS', slug: '../x' }, null, NOW)).toBeNull();
    expect(mapTournament({}, null, NOW)).toBeNull();
  });

  it('marks future events upcoming with no top teams', () => {
    const t = mapTournament(
      { host: 'TLS', slug: 'cup-1', title: '  Big   Cup ', startAtUtc: new Date(NOW + HOUR).toISOString() },
      null,
      NOW,
    );
    expect(t).toMatchObject({
      slug: 'cup-1',
      name: 'Big Cup',
      status: 'upcoming',
      topTeams: [],
      host: 'The Last Safe',
      url: 'https://wzlabs.it/tournament/cup-1',
    });
  });

  it('marks a started event without a winner live inside the 6 h window, finished after it', () => {
    const live = mapTournament({ host: 'TLS', slug: 'a', startAtUtc: new Date(NOW - HOUR).toISOString() }, null, NOW);
    const done = mapTournament(
      { host: 'TLS', slug: 'b', startAtUtc: new Date(NOW - 7 * HOUR).toISOString() },
      null,
      NOW,
    );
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
      { host: 'TLS', slug: 's', winner: 'B', startAtUtc: new Date(NOW - 2 * HOUR).toISOString(), data: { rows } },
      null,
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
    const t = mapTournament({ host: 'TLS', slug: 's', winner: 'R', startAtUtc: '2026-01-01T00:00:00Z' }, recap, NOW);
    expect(t?.topTeams).toEqual([{ place: 1, team: 'R', score: 42.3 }]);
  });

  it('only extracts real Twitch logins from streamUrl', () => {
    const at = (streamUrl: string) => mapTournament({ host: 'TLS', slug: 'x', streamUrl }, null, NOW)?.stream;
    expect(at('https://www.twitch.tv/TheLastSafe/')).toBe('thelastsafe');
    expect(at('https://twitch.tv/..')).toBeNull();
    expect(at('https://example.com/thelastsafe')).toBeNull();
  });

  it('returns tournaments with no prize field', () => {
    const t = mapTournament({ host: 'TLS', slug: 'cup', winner: 'W', startAtUtc: '2026-01-01T00:00:00Z' }, null, NOW);
    expect(t).not.toBeNull();
    expect(Object.keys(t ?? {})).toEqual([
      'slug',
      'name',
      'date',
      'host',
      'status',
      'winner',
      'topTeams',
      'stream',
      'url',
      'circuit',
      'teamSize',
      'games',
      'teams',
      'matchPoint',
    ]);
    expect(t).not.toHaveProperty('prize');
  });
});

describe('circuitOf', () => {
  it('files Beru events, BNC days and the ITA org scrim under Beru Scrims, whoever typed the host', () => {
    expect(circuitOf({ group: 'Beru Scrims', host: 'BERU', title: 'ITA ORG SCRIM' })).toBe('beru');
    expect(circuitOf({ host: 'BERU', title: 'BNC DAY ONE' })).toBe('beru');
    expect(circuitOf({ host: 'TLS', title: 'BNC DAY FOUR' })).toBe('beru');
    expect(circuitOf({ host: 'TheLastSafe', title: 'BNC GLOBAL STANDINGS' })).toBe('beru');
    expect(circuitOf({ host: 'The Last Safe', title: 'Beru Scrims 04/11' })).toBe('beru');
  });

  it('files The Last Safe events and their collaborations under TLS', () => {
    expect(circuitOf({ group: 'TLS_Private dei Soldati', host: 'CWI', title: 'PRIVATA DEI SOLDATI' })).toBe('tls');
    expect(circuitOf({ host: 'Tls', title: 'LA PRIVATA DEI SOLDATI' })).toBe('tls');
    expect(circuitOf({ host: 'thelastsafe', title: 'SWITCH DEI SOLDATI' })).toBe('tls');
    expect(circuitOf({ group: 'TLS_BV', host: 'TLS x BV', title: 'SWITCH BATTLE TLS vs BV' })).toBe('tls');
    expect(circuitOf({ host: 'TLS X IG', title: 'TRIALS' })).toBe('tls');
  });

  it('drops every other circuit', () => {
    expect(circuitOf({ group: 'EWC 2026_EU Quals', host: 'CALL OF DUTY', title: 'EU Quals' })).toBeNull();
    expect(circuitOf({ group: 'PULLZE CHECK 2026', host: 'Repullze', title: 'FAME&FIREPOWER' })).toBeNull();
    expect(circuitOf({ host: 'PCL', title: 'Week 3' })).toBeNull();
    expect(circuitOf({})).toBeNull();
  });
});

describe('mapTournament format', () => {
  it('reads team size, games, team count and match point as plain numbers', () => {
    const rows = Array.from({ length: 16 }, (_, i) => ({ teamName: `T${i}`, rounds: [{ total: 1 }] }));
    const t = mapTournament(
      { host: 'TLS', slug: 'f', teamSize: 3, totalGames: 6, matchPoint: null, data: { rows } },
      null,
      NOW,
    );
    expect(t).toMatchObject({ circuit: 'tls', teamSize: 3, games: 6, teams: 16, matchPoint: null });
  });

  it('gives null for missing or nonsense format values', () => {
    const t = mapTournament({ host: 'BERU', slug: 'g', teamSize: 'three', totalGames: -2, matchPoint: 135 }, null, NOW);
    expect(t).toMatchObject({ circuit: 'beru', teamSize: null, games: null, teams: null, matchPoint: 135 });
  });

  it('returns null for an event outside the two circuits', () => {
    expect(mapTournament({ host: 'EWC', slug: 'ewc' }, null, NOW)).toBeNull();
  });
});

describe('normaliseHost', () => {
  it('writes every spelling of The Last Safe the same way', () => {
    for (const v of ['TLS', 'tls', 'TheLastSafe', 'thelastsafe', 'The Last Safe', ' the  last safe ', 'The_Last_Safe'])
      expect(normaliseHost(v), v).toBe('The Last Safe');
  });

  it('keeps other hosts as typed (trimmed) and drops empty values', () => {
    expect(normaliseHost('  WZLabs  ')).toBe('WZLabs');
    expect(normaliseHost('TLS Esports')).toBe('TLS Esports');
    expect(normaliseHost('')).toBeNull();
    expect(normaliseHost(42)).toBeNull();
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
    const out = await buildLive({ TWITCH_CHANNELS: 'thelastsafe,other_one' });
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
    const out = await buildLive({
      TWITCH_CLIENT_ID: 'id',
      TWITCH_CLIENT_SECRET: 'secret',
      TWITCH_CHANNELS: 'thelastsafe,quiet_one,missing_one',
    });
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
    const out = await buildLive({ TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 's' });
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
    const out = await buildLive({ TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 's' });
    expect(out.channels).toEqual([{ name: 'thelastsafe', live: null, title: null, viewers: null, lastVod: null }]);
  });

  it('keeps TLS and Beru Scrims only, groups, orders and limits them; skips private ones', async () => {
    const at = (h: number) => new Date(NOW + h * HOUR).toISOString();
    const list = [
      { host: 'TLS', slug: 'private', isPrivate: true, startAtUtc: at(5) },
      { host: 'TLS', slug: 'up-late', startAtUtc: at(48) },
      { group: 'Beru Scrims', slug: 'up-soon', startAtUtc: at(2) },
      { host: 'TLS', slug: 'live-now', startAtUtc: at(-1) },
      { host: 'CALL OF DUTY', group: 'EWC 2026_EU Quals', slug: 'other-circuit', startAtUtc: at(3) },
      ...Array.from({ length: 11 }, (_, i) => ({
        host: 'TLS',
        slug: `old-${i}`,
        winner: 'W',
        startAtUtc: at(-24 * (i + 1)),
      })),
    ];
    stubFetch({
      'https://wzlabs.it/api/tournament/virtualize': () => wzList(list),
      'https://wzlabs.it/api/tournament/recap': () => ({ latest: null }),
    });
    const out = await buildLive({});
    expect(out.tournaments.upcoming.map((t) => t.slug)).toEqual(['live-now', 'up-soon', 'up-late']);
    expect(out.tournaments.past.map((t) => t.slug)).toEqual(
      Array.from({ length: 6 }, (_, i) => `old-${i}`), // up to six per circuit
    );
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
    expect(Object.keys(body).sort()).toEqual(['channels', 'news', 'tournaments', 'updatedAt']);
  });
});
