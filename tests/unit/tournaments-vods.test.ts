import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tournament, TournamentsResult } from '../../src/lib/live-types';
import { resetTokenCache } from '../../src/lib/live';
import { parseTournament, parseTournamentVod } from '../../src/lib/tournaments-parse';
import { attachPastVods, buildTournamentsWithVods } from '../../src/lib/tournaments-vods';
import { GQL_URL, resetVodsCache, type Vod } from '../../src/lib/twitch-vods';
import { GET as getTournaments } from '../../src/pages/api/tournaments';
import { GET as getVods, prerender } from '../../src/pages/api/vods';

const GQL_OK: unknown = JSON.parse(readFileSync(new URL('../fixtures/twitch/gql-videos-ok.json', import.meta.url), 'utf8'));
const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const VOD_URL = 'https://www.twitch.tv/videos/2940592228';
const THUMB = 'https://static-cdn.jtvnw.net/cf_vods/x/thumb/thumb0-640x360.jpg';
const fmt = { teamSize: 3, games: 6, mode: 'placement' as const, targetScore: null };
const t = (o: Partial<Tournament> = {}): Tournament => ({
  slug: 's', name: 'Beru Nation League', date: '2026-11-25T19:00:00.000Z', host: 'BERU', status: 'finished',
  format: fmt, stream: 'thelastsafe', url: 'https://wzlabs.it/tournament/s', leaderboard: null, ...o,
});
const vod = (id: string, createdAt: string): Vod => ({
  id, title: `VOD ${id}`, createdAt, durationSec: 100, thumbnail: THUMB, preview: null, url: `https://www.twitch.tv/videos/${id}`, login: 'thelastsafe',
});
const result = (o: Partial<TournamentsResult> = {}): TournamentsResult => ({
  status: 'ok', upcoming: [], past: [], updatedAt: 'u', ...o,
});

beforeEach(() => {
  resetVodsCache();
  resetTokenCache();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('parseTournamentVod', () => {
  const good = { url: VOD_URL, thumbnail: THUMB, title: ' Day two ', durationSec: 11772 };
  it('keeps a valid archive', () => {
    expect(parseTournamentVod(good)).toEqual({ url: VOD_URL, thumbnail: THUMB, title: ' Day two ', durationSec: 11772 });
  });
  it.each([
    'http://www.twitch.tv/videos/1',
    'https://twitch.tv/videos/1',
    'https://www.twitch.tv/videos/1x',
    'https://www.twitch.tv/videos/1?autoplay=true',
    'https://www.twitch.tv.evil.example/videos/1',
    'https://www.twitch.tv/thelastsafe',
    'javascript:alert(1)',
  ])('rejects the vod url %s', (url) => expect(parseTournamentVod({ ...good, url })).toBeNull());
  it.each([
    'http://static-cdn.jtvnw.net/x.jpg',
    'https://static-cdn.jtvnw.net.evil.example/x.jpg',
    'https://evil.example/x.jpg',
    'https://u:p@static-cdn.jtvnw.net/x.jpg',
    'https://static-cdn.jtvnw.net:8443/x.jpg',
    'not a url',
    5,
  ])('drops the thumbnail %s', (thumbnail) => expect(parseTournamentVod({ ...good, thumbnail })?.thumbnail).toBeNull());
  it('rejects a bad duration or a non-object', () => {
    expect(parseTournamentVod({ ...good, durationSec: 0 })).toBeNull();
    expect(parseTournamentVod({ ...good, durationSec: '60' })).toBeNull();
    expect(parseTournamentVod(null)).toBeNull();
  });
  it('reads a vod only on a finished TLS/BERU event', () => {
    const base = { slug: 's', name: 'N', host: 'TLS', url: 'https://wzlabs.it/tournament/s', vod: good };
    expect(parseTournament({ ...base, status: 'finished' })?.vod).toMatchObject({ url: VOD_URL });
    expect(parseTournament({ ...base, status: 'finished', host: 'X' })).not.toHaveProperty('vod');
    expect(parseTournament({ ...base, status: 'live' })).not.toHaveProperty('vod');
    expect(parseTournament({ ...base, status: 'upcoming' })).not.toHaveProperty('vod');
  });
});

describe('attachPastVods', () => {
  it('attaches the closest archive to finished events only, without mutating the input', () => {
    const input = result({ upcoming: [t({ status: 'upcoming', slug: 'u' })], past: [t(), t({ slug: 'old', date: '2026-10-01T19:00:00.000Z' })] });
    const before = JSON.stringify(input);
    const out = attachPastVods(input, [vod('1', '2026-11-25T19:15:14Z'), vod('2', '2026-11-24T19:49:22Z')]);
    expect(out.past[0]?.vod).toEqual({ url: 'https://www.twitch.tv/videos/1', thumbnail: THUMB, title: 'VOD 1', durationSec: 100 });
    expect(out.past[1]?.vod).toBeNull();
    expect(out.upcoming[0]).not.toHaveProperty('vod');
    expect(JSON.stringify(input)).toBe(before);
    expect(JSON.stringify(out)).not.toMatch(/login|createdAt/);
  });
  it('skips a past event without a host', () => {
    expect(attachPastVods(result({ past: [t({ host: null })] }), [vod('1', '2026-11-25T19:00:00Z')]).past[0]).not.toHaveProperty('vod');
  });
});

describe('buildTournamentsWithVods', () => {
  const now = Date.parse('2026-11-26T12:00:00Z');
  const wz = (startAtUtc: string) => ({
    tournaments: [{ slug: 'bnl-2', title: 'Beru Nation League', host: 'BERU', startAtUtc, teamSize: 3, totalGames: 6, winner: 'W' }],
  });

  it('matches past events against thelastsafe archives', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(String(u));
      return String(u) === GQL_URL ? json(GQL_OK) : json(wz('2026-11-25T19:00:00Z'));
    });
    const r = await buildTournamentsWithVods({}, now);
    expect(r.past[0]?.vod?.url).toBe('https://www.twitch.tv/videos/2940592228');
    expect(JSON.stringify(r)).not.toContain('"W"');
    expect(urls.filter((u) => u === GQL_URL)).toHaveLength(1);
  });

  it('tolerates a VOD failure: tournaments unchanged, no vod key', async () => {
    vi.stubGlobal('fetch', async (u: string) => (String(u) === GQL_URL ? json({}, 429) : json(wz('2026-11-25T19:00:00Z'))));
    const r = await buildTournamentsWithVods({}, now);
    expect(r.status).toBe('ok');
    expect(r.past[0]).not.toHaveProperty('vod');
  });

  it('does not call Twitch when there is no past event', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(String(u));
      return json(wz('2026-11-27T19:00:00Z'));
    });
    await buildTournamentsWithVods({}, now);
    expect(urls.some((u) => u.includes('twitch'))).toBe(false);
  });
});

describe('GET /api/tournaments with VODs', () => {
  it('still answers when every upstream fails', async () => {
    vi.stubGlobal('fetch', async () => json({}, 503));
    const res = await (getTournaments({} as Parameters<typeof getTournaments>[0]) as Promise<Response>);
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe('error');
  });
});

describe('GET /api/vods', () => {
  const call = (q = '') =>
    getVods({ url: new URL(`https://example.test/api/vods${q}`) } as Parameters<typeof getVods>[0]) as Promise<Response>;

  it('is on demand; defaults to thelastsafe; caches 10 min + SWR when ok', async () => {
    expect(prerender).toBe(false);
    vi.stubEnv('TWITCH_CLIENT_ID', '');
    vi.stubEnv('TWITCH_CHANNELS', '');
    vi.stubGlobal('fetch', async () => json(GQL_OK));
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=600, stale-while-revalidate=1200');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.vods).toHaveLength(3);
    expect(typeof body.updatedAt).toBe('string');
  });

  it('caches only 10 s on a failure', async () => {
    vi.stubEnv('TWITCH_CLIENT_ID', '');
    vi.stubGlobal('fetch', async () => json({}, 403));
    const res = await call('?login=thelastsafe');
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=10');
    expect(await res.json()).toMatchObject({ status: 'blocked', vods: [] });
  });

  it('refuses a login outside TWITCH_CHANNELS without calling Twitch', async () => {
    vi.stubEnv('TWITCH_CHANNELS', 'thelastsafe,other_one');
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(String(u));
      return json(GQL_OK);
    });
    const bad = await call('?login=shroud');
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({ status: 'error', vods: [] });
    expect((await call('?login=<x>')).status).toBe(400);
    expect(urls).toHaveLength(0);
    expect((await call('?login=Other_One')).status).toBe(200);
  });
});
