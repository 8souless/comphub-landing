import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAST_LIMIT, UPCOMING_LIMIT, hostOf, leaderboardOf, mapEvent, shapeList, statusOf, twitchLogin } from '../../src/lib/tournaments';
import { buildTournaments, resetTournamentsCache } from '../../src/lib/tournaments-source';
import { parseTournament, parseTournamentsResult } from '../../src/lib/tournaments-parse';
import { GET, prerender } from '../../src/pages/api/tournaments';

const now = Date.parse('2026-11-25T12:00:00Z');
const H = 3600_000;
const iso = (offsetMs: number): string => new Date(now + offsetMs).toISOString();
const ev = (o: Record<string, unknown> = {}) => ({
  slug: 'cup-1', title: ' Beru  Cup ', host: 'BERU', startAtUtc: iso(-1 * H), teamSize: 3, totalGames: 6,
  tournamentMode: 0, winner: '', ...o,
});

describe('statusOf', () => {
  it('derives upcoming, live, finished', () => {
    expect(statusOf(now + 1, false, now)).toBe('upcoming');
    expect(statusOf(now - H, false, now)).toBe('live');
    expect(statusOf(now - H, true, now)).toBe('finished');
    expect(statusOf(now - 7 * H, false, now)).toBe('finished');
  });
});

describe('hostOf', () => {
  it.each([
    [{ title: 'BNC DAY ONE', host: 'TLS' }, 'BERU'],
    [{ title: 'Beru Scrims 04/11', host: 'The Last Safe' }, 'BERU'],
    [{ title: 'X', host: 'BERU' }, 'BERU'],
    [{ title: 'X', group: 'Beru Scrims' }, 'BERU'],
    [{ title: 'La privata', host: 'TLS' }, 'TLS'],
    [{ title: 'La privata', host: 'TheLastSafe' }, 'TLS'],
    [{ title: 'Scrim', host: 'bv x tls' }, 'TLS'],
    [{ title: 'Scrim', host: 'TLS x BV' }, 'TLS'],
    [{ title: 'Scrim', group: 'TLS_IG' }, 'TLS'],
    [{ title: 'Scrim', host: 'xtls' }, null],
    [{ title: 'Scrim', host: 'tlsx' }, null],
    [{ title: 'Scrim', host: 'bv xtls cup' }, null],
    [{ title: 'Other', host: 'Repullze' }, null],
  ])('%j -> %s', (t, expected) => expect(hostOf(t, null)).toBe(expected));
  it('matches by stream login', () => expect(hostOf({ title: 'Z', host: '.' }, 'thelastsafe')).toBe('TLS'));
});

describe('twitchLogin', () => {
  it('accepts only twitch channel urls', () => {
    expect(twitchLogin('https://www.twitch.tv/TheLastSafe/')).toBe('thelastsafe');
    for (const bad of ['', '.', '..', '-', 'https://evil.example/x', 5, null]) expect(twitchLogin(bad)).toBeNull();
  });
});

describe('mapEvent', () => {
  it('maps fields and never carries a winner', () => {
    const t = mapEvent(ev({ winner: 'NOIR', players: ['a'] }), now);
    expect(t).toEqual({
      slug: 'cup-1', name: 'Beru Cup', date: iso(-H), host: 'BERU', status: 'finished',
      format: { teamSize: 3, games: 6, mode: 'placement', targetScore: null },
      stream: null, url: 'https://wzlabs.it/tournament/cup-1', leaderboard: null,
    });
    expect(JSON.stringify(t)).not.toMatch(/NOIR|winner|players/);
  });
  it('target-score mode keeps the target, placement ignores it', () => {
    expect(mapEvent(ev({ tournamentMode: 1, targetScore: 135 }), now)?.format).toMatchObject({ mode: 'target-score', targetScore: 135 });
    expect(mapEvent(ev({ targetScore: 135 }), now)?.format.targetScore).toBeNull();
  });
  it('tolerates odd format values', () => {
    expect(mapEvent(ev({ teamSize: 'x', totalGames: -2 }), now)?.format).toMatchObject({ teamSize: null, games: null });
  });
  it('rejects private, unsafe slug, undated, other hosts and wrong types', () => {
    expect(mapEvent(ev({ isPrivate: true }), now)).toBeNull();
    expect(mapEvent(ev({ slug: '../x' }), now)).toBeNull();
    expect(mapEvent(ev({ slug: 5 }), now)).toBeNull();
    expect(mapEvent(ev({ startAtUtc: 'soon' }), now)).toBeNull();
    expect(mapEvent(ev({ startAtUtc: undefined }), now)).toBeNull();
    expect(mapEvent(ev({ title: 'FAME', host: 'Repullze' }), now)).toBeNull();
    expect(mapEvent(null, now)).toBeNull();
    expect(mapEvent([], now)).toBeNull();
  });
  it('falls back to the slug for the name', () => expect(mapEvent(ev({ title: '   ', host: 'TLS' }), now)?.name).toBe('cup-1'));
});

describe('shapeList', () => {
  it('orders live, then upcoming by start, lists every finished event newest first', () => {
    const raw = [
      ev({ slug: 'up2', startAtUtc: iso(48 * H) }),
      ev({ slug: 'up1', startAtUtc: iso(24 * H) }),
      ev({ slug: 'live', startAtUtc: iso(-H) }),
      ...[1, 2, 3, 4, 5].map((d) => ev({ slug: `old${d}`, startAtUtc: iso(-d * 24 * H), winner: 'W' })),
    ];
    const { lists } = shapeList(raw, now);
    expect(lists.upcoming.map((t) => t.slug)).toEqual(['live', 'up1', 'up2']);
    expect(lists.past.map((t) => t.slug)).toEqual(['old1', 'old2', 'old3', 'old4', 'old5']);
    expect(JSON.stringify(lists.past)).not.toMatch(/winner|"W"/);
  });
  it('caps finished events at PAST_LIMIT newest first and leaves the upcoming cap alone', () => {
    const raw = [
      ...Array.from({ length: 9 }, (_, d) => ev({ slug: `up${d}`, startAtUtc: iso((d + 1) * 24 * H) })),
      ...Array.from({ length: PAST_LIMIT + 6 }, (_, d) => ev({ slug: `old${d}`, startAtUtc: iso(-(d + 1) * 24 * H), winner: 'W' })),
    ];
    const { lists } = shapeList(raw, now);
    expect(PAST_LIMIT).toBe(24);
    expect(lists.past).toHaveLength(PAST_LIMIT);
    expect(lists.past[0]?.slug).toBe('old0');
    expect(lists.past.at(-1)?.slug).toBe(`old${PAST_LIMIT - 1}`);
    expect(lists.upcoming).toHaveLength(UPCOMING_LIMIT);
  });
  it('is empty for non-arrays and counts malformed items', () => {
    expect(shapeList({}, now)).toEqual({ lists: { upcoming: [], past: [] }, malformed: 0 });
    expect(shapeList([5, null, { title: 'Beru' }, ev({ title: 'Z', host: 'Other' })], now).malformed).toBe(3);
  });
  it('caps upcoming at 6', () => {
    const raw = Array.from({ length: 9 }, (_, i) => ev({ slug: `u${i}`, startAtUtc: iso((i + 1) * H) }));
    expect(shapeList(raw, now).lists.upcoming).toHaveLength(6);
  });
});

describe('leaderboardOf', () => {
  const row = (name: string, totals: unknown[]) => ({ displayTeamName: name, rounds: totals.map((total) => ({ total })) });
  it('sums round totals, sorts descending, top 5, with games played', () => {
    const rows = ['a', 'b', 'c', 'd', 'e', 'f'].map((n, i) => row(n, [i, i]));
    const lb = leaderboardOf({ data: { rows } });
    expect(lb).toHaveLength(5);
    expect(lb?.[0]).toEqual({ position: 1, team: 'f', score: 10, games: 2 });
  });
  it('ignores junk rows and non-numeric totals; null when nothing usable', () => {
    expect(leaderboardOf({ data: { rows: [null, 5, { rounds: [] }, { teamName: 'T', rounds: [{ total: 'x' }, { total: 4 }] }] } })).toEqual([
      { position: 1, team: 'T', score: 4, games: 2 },
    ]);
    expect(leaderboardOf(null)).toBeNull();
    expect(leaderboardOf({ data: { rows: [] } })).toBeNull();
  });
});

describe('parseTournament / parseTournamentsResult', () => {
  const good = {
    slug: 's', name: 'N', status: 'live', host: 'TLS', url: 'https://wzlabs.it/tournament/s', winner: 'X',
    format: { teamSize: 3, games: 6, mode: 'target-score', targetScore: 9 },
    leaderboard: [{ position: 1, team: 'A', score: 3, games: 1 }, { team: 'bad' }],
  };
  it.each([
    'https://wzlabs.it.evil.example/tournament/s',
    'https://wzlabs.it@evil.example/tournament/s',
    'https://user:pw@wzlabs.it/tournament/s',
    'http://wzlabs.it/tournament/s',
    'https://wzlabs.it/other/s',
    'https://wzlabs.it:8443/tournament/s',
    'javascript:alert(1)',
    'not a url',
  ])('rejects the unsafe url %s', (url) => expect(parseTournament({ ...good, url })?.url).toBe(''));
  it('rebuilds fields, drops winner, bad host, foreign urls, bad rows', () => {
    const t = parseTournament(good);
    expect(t).toMatchObject({ host: 'TLS', leaderboard: [{ position: 1, team: 'A', score: 3, games: 1 }], format: { targetScore: 9 } });
    expect(JSON.stringify(t)).not.toContain('winner');
    expect(parseTournament({ ...good, host: 'X', url: 'https://evil.example', status: 'finished' })).toMatchObject({ host: null, url: '', leaderboard: null });
    expect(parseTournament({ ...good, leaderboard: 'x' })?.leaderboard).toBeNull();
    expect(parseTournament({ ...good, format: 5 })?.format.mode).toBe('placement');
    expect(parseTournament({ ...good, status: 'weird' })).toBeNull();
    expect(parseTournament(null)).toBeNull();
  });
  it('validates the result envelope', () => {
    expect(parseTournamentsResult({ status: 'ok', upcoming: [good], past: 'x', updatedAt: 'u' })).toMatchObject({ status: 'ok', past: [] });
    expect(parseTournamentsResult({ status: 'nope' })).toBeNull();
    expect(parseTournamentsResult(5)).toBeNull();
  });
});

type Reply = { ok: boolean; status: number; json: () => Promise<unknown> };
const reply = (body: unknown, ok = true): Reply => ({ ok, status: ok ? 200 : 503, json: async () => body });

function stub(handler: (url: string) => Reply | Error) {
  const urls: string[] = [];
  vi.stubGlobal('fetch', async (u: string) => {
    urls.push(String(u));
    const r = handler(String(u));
    if (r instanceof Error) throw r;
    return r;
  });
  return urls;
}

describe('buildTournaments', () => {
  beforeEach(resetTournamentsCache);
  afterEach(() => vi.unstubAllGlobals());

  it('error when the list is unreachable or not a list', async () => {
    stub(() => reply({}, false));
    expect((await buildTournaments(now)).status).toBe('error');
    resetTournamentsCache();
    stub(() => reply({ tournaments: 'x' }));
    expect((await buildTournaments(now)).status).toBe('error');
    resetTournamentsCache();
    stub(() => new Error('timeout'));
    expect(await buildTournaments(now)).toMatchObject({ status: 'error', upcoming: [], past: [] });
  });

  it('empty when nothing matches', async () => {
    stub(() => reply({ tournaments: [ev({ host: 'Other', title: 'Z' })] }));
    expect((await buildTournaments(now)).status).toBe('empty');
  });

  it('ok: uses Count=20, fetches the slug detail only for live events, caches 60 s', async () => {
    const urls = stub((u) =>
      u.includes('/slug/')
        ? reply({ data: { rows: [{ teamName: 'Alpha', rounds: [{ total: 7 }] }] } })
        : reply({ tournaments: [ev({ slug: 'live-1' }), ev({ slug: 'next', startAtUtc: iso(H) }), ev({ slug: 'old', startAtUtc: iso(-48 * H), winner: 'W' })] }),
    );
    const r = await buildTournaments(now);
    expect(r.status).toBe('ok');
    expect(r.upcoming.map((t) => [t.slug, t.status])).toEqual([['live-1', 'live'], ['next', 'upcoming']]);
    expect(r.upcoming[0]?.leaderboard).toEqual([{ position: 1, team: 'Alpha', score: 7, games: 1 }]);
    expect(r.upcoming[1]?.leaderboard).toBeNull();
    expect(r.past[0]?.leaderboard).toBeNull();
    expect(urls.filter((u) => u.includes('Count=20'))).toHaveLength(1);
    expect(urls.filter((u) => u.includes('/slug/live-1'))).toHaveLength(1);
    await buildTournaments(now);
    expect(urls).toHaveLength(2);
  });

  it('partial when a live leaderboard cannot be fetched or an item is malformed', async () => {
    stub((u) => (u.includes('/slug/') ? reply({}, false) : reply({ tournaments: [ev()] })));
    const r = await buildTournaments(now);
    expect(r.status).toBe('partial');
    expect(r.upcoming[0]).toMatchObject({ status: 'live', leaderboard: null });
    resetTournamentsCache();
    stub(() => reply({ tournaments: [ev({ slug: 'n', startAtUtc: iso(H) }), 42] }));
    expect((await buildTournaments(now)).status).toBe('partial');
  });

  it('evicts the oldest cache entry past the cap', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(String(u));
      return reply({ tournaments: [] });
    });
    await buildTournaments(now);
    await buildTournaments(now);
    expect(urls).toHaveLength(1);
  });
});

describe('GET /api/tournaments', () => {
  beforeEach(resetTournamentsCache);
  afterEach(() => vi.unstubAllGlobals());
  const call = () => GET({} as Parameters<typeof GET>[0]) as Promise<Response>;
  it('is on demand with 60 s cache when healthy and 10 s on error', async () => {
    expect(prerender).toBe(false);
    stub(() => reply({ tournaments: [] }));
    const ok = await call();
    expect(ok.headers.get('Cache-Control')).toBe('public, s-maxage=60, stale-while-revalidate=120');
    expect(ok.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect((await ok.json()).status).toBe('empty');
    resetTournamentsCache();
    stub(() => reply({}, false));
    const bad = await call();
    expect(bad.headers.get('Cache-Control')).toBe('public, s-maxage=10');
    expect((await bad.json()).status).toBe('error');
  });
});
