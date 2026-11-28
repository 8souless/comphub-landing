import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTokenCache } from '../../src/lib/live';
import {
  GQL_URL,
  PUBLIC_WEB_CLIENT_ID,
  VIDEOS_QUERY,
  fetchVods,
  gqlThumbnail,
  matchVod,
  parseGqlVods,
  resetVodsCache,
  type Vod,
} from '../../src/lib/twitch-vods';

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../fixtures/twitch/${name}`, import.meta.url), 'utf8'));

const GQL_OK = fixture('gql-videos-ok.json');
const GQL_PQ_MISSING = fixture('gql-persisted-query-not-found.json');
const GQL_INTEGRITY = fixture('gql-integrity-failed.json');
const HELIX_VIDEOS = fixture('helix-videos-ok.json');

const jsonResponse = (body: unknown, status = 200, type = 'application/json'): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': type } });

type Handler = (url: string, init?: RequestInit) => Response | Error;

function stubFetch(handler: Handler) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const r = handler(url, init);
    if (r instanceof Error) throw r;
    return r;
  });
  return calls;
}

const ENV = { TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 'secret' };

beforeEach(() => {
  resetVodsCache();
  resetTokenCache();
});
afterEach(() => vi.unstubAllGlobals());

describe('fetchVods via the public GraphQL read (no keys)', () => {
  it('ok: maps the recorded fixture to validated Vods', async () => {
    const calls = stubFetch(() => jsonResponse(GQL_OK));
    const r = await fetchVods('TheLastSafe');
    expect(r.status).toBe('ok');
    expect(r.vods).toHaveLength(3);
    expect(r.vods[0]).toEqual({
      id: '2940592228',
      title: 'BERU NATION LEAGUE - DAY TWO - NUOVI ALERT - !INSTAGRAM !DISCORD',
      createdAt: '2026-11-25T19:15:14.000Z',
      durationSec: 11772,
      thumbnail:
        'https://static-cdn.jtvnw.net/cf_vods/d3fi1amfgojobc/b9d77d014393725927f2_thelastsafe_319558023910_1795634108//thumb/thumb0-640x360.jpg',
      preview:
        'https://d3fi1amfgojobc.cloudfront.net/b9d77d014393725927f2_thelastsafe_319558023910_1795634108/storyboards/2940592228-strip-0.jpg',
      url: 'https://www.twitch.tv/videos/2940592228',
      login: 'thelastsafe',
    });
    // A storyboard outside Twitch's CDN pattern is dropped, the VOD itself stays.
    expect(r.vods[1]?.preview).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it('sends the learned request: POST gql, public web Client-Id, persisted query, archives by time', async () => {
    const calls = stubFetch(() => jsonResponse(GQL_OK));
    await fetchVods('thelastsafe');
    const { url, init } = calls[0]!;
    expect(url).toBe(GQL_URL);
    expect(init?.method).toBe('POST');
    expect((init?.headers as Record<string, string>)['Client-Id']).toBe(PUBLIC_WEB_CLIENT_ID);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({
      operationName: VIDEOS_QUERY.name,
      variables: { channelOwnerLogin: 'thelastsafe', broadcastType: 'ARCHIVE', videoSort: 'TIME', limit: 20 },
      extensions: { persistedQuery: { version: 1, sha256Hash: VIDEOS_QUERY.sha256 } },
    });
    expect(JSON.stringify(init?.headers)).not.toMatch(/authorization/i);
  });

  it.each([403, 429, 401])('blocked on HTTP %i', async (status) => {
    stubFetch(() => jsonResponse({}, status));
    expect(await fetchVods('thelastsafe')).toEqual({ status: 'blocked', vods: [] });
  });

  it('blocked on an HTML challenge page, even with 200', async () => {
    stubFetch(() => new Response('<html>verify you are human</html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    expect((await fetchVods('thelastsafe')).status).toBe('blocked');
  });

  it('blocked when GraphQL reports a failed integrity check', async () => {
    stubFetch(() => jsonResponse(GQL_INTEGRITY));
    expect((await fetchVods('thelastsafe')).status).toBe('blocked');
  });

  it('changed when the persisted query is gone or the shape moved', async () => {
    stubFetch(() => jsonResponse(GQL_PQ_MISSING));
    expect((await fetchVods('thelastsafe')).status).toBe('changed');
    resetVodsCache();
    stubFetch(() => jsonResponse({ data: { user: { videos: { nodes: [] } } } }));
    expect((await fetchVods('thelastsafe')).status).toBe('changed');
    resetVodsCache();
    stubFetch(() => new Response('{not json', { status: 200, headers: { 'content-type': 'application/json' } }));
    expect((await fetchVods('thelastsafe')).status).toBe('changed');
  });

  it('error on a timeout, a network failure, a 5xx or a body over 1 MB; never throws', async () => {
    stubFetch(() => new DOMException('The operation timed out.', 'TimeoutError'));
    expect(await fetchVods('thelastsafe')).toEqual({ status: 'error', vods: [] });
    resetVodsCache();
    stubFetch(() => new TypeError('fetch failed'));
    expect((await fetchVods('thelastsafe')).status).toBe('error');
    resetVodsCache();
    stubFetch(() => jsonResponse({}, 502));
    expect((await fetchVods('thelastsafe')).status).toBe('error');
    resetVodsCache();
    stubFetch(() => new Response('{}', { status: 200, headers: { 'content-length': String(2 * 1024 * 1024) } }));
    expect((await fetchVods('thelastsafe')).status).toBe('error');
  });

  it('rejects an invalid login without any request', async () => {
    const calls = stubFetch(() => jsonResponse(GQL_OK));
    for (const bad of ['', 'a b', '<x>', 'x'.repeat(26), 42 as unknown as string]) {
      expect(await fetchVods(bad)).toEqual({ status: 'error', vods: [] });
    }
    expect(calls).toHaveLength(0);
  });

  it('caches by login for 10 minutes, failures for 1 minute', async () => {
    const calls = stubFetch(() => jsonResponse(GQL_OK));
    const t0 = Date.parse('2026-11-26T12:00:00Z');
    await fetchVods('thelastsafe', { now: t0 });
    await fetchVods('TheLastSafe', { now: t0 + 9 * 60_000 });
    expect(calls).toHaveLength(1);
    await fetchVods('thelastsafe', { now: t0 + 11 * 60_000 });
    expect(calls).toHaveLength(2);
    await fetchVods('other_one', { now: t0 });
    expect(calls).toHaveLength(3);

    resetVodsCache();
    const failing = stubFetch(() => jsonResponse({}, 429));
    await fetchVods('thelastsafe', { now: t0 });
    await fetchVods('thelastsafe', { now: t0 + 30_000 });
    expect(failing).toHaveLength(1);
    await fetchVods('thelastsafe', { now: t0 + 61_000 });
    expect(failing).toHaveLength(2);
  });

  it('a cached result cannot be mutated by a caller', async () => {
    stubFetch(() => jsonResponse(GQL_OK));
    const first = await fetchVods('thelastsafe');
    first.vods.length = 0;
    expect((await fetchVods('thelastsafe')).vods).toHaveLength(3);
  });
});

describe('parseGqlVods validation', () => {
  const node = (o: Record<string, unknown>) => ({
    id: '123',
    title: '  A   title ',
    publishedAt: '2026-11-20T10:00:00Z',
    lengthSeconds: 60,
    previewThumbnailURL: 'https://static-cdn.jtvnw.net/cf_vods/x/thumb/thumb0-320x180.jpg',
    ...o,
  });
  const wrap = (...nodes: unknown[]) => ({ data: { user: { videos: { edges: nodes.map((n) => ({ node: n })) } } } });

  it('drops items with a bad id, date or duration; keeps the rest', () => {
    const r = parseGqlVods(
      wrap(node({}), node({ id: '12a' }), node({ publishedAt: 'nope' }), node({ lengthSeconds: -5 }), node({ lengthSeconds: '60' }), null),
      'thelastsafe',
    );
    expect(r.status).toBe('ok');
    expect(r.vods.map((v) => v.id)).toEqual(['123']);
    expect(r.vods[0]?.title).toBe('A title');
  });

  it('changed when every item is malformed', () => {
    expect(parseGqlVods(wrap(node({ id: null })), 'thelastsafe').status).toBe('changed');
  });

  it('an unknown channel (user null) is ok and empty', () => {
    expect(parseGqlVods({ data: { user: null } }, 'nobody')).toEqual({ status: 'ok', vods: [] });
  });

  it('other GraphQL errors are an error, not blocked or changed', () => {
    expect(parseGqlVods({ errors: [{ message: 'service timeout' }] }, 'x').status).toBe('error');
    expect(parseGqlVods('x', 'x').status).toBe('changed');
  });

  it.each([
    ['http://static-cdn.jtvnw.net/a/thumb0-320x180.jpg', null],
    ['https://static-cdn.jtvnw.net.evil.example/a/thumb0-320x180.jpg', null],
    ['https://evil.example/a/thumb0-320x180.jpg', null],
    ['https://vod-secure.twitch.tv/_404/404_processing_320x180.png', null],
    ['https://static-cdn.jtvnw.net/a/thumb0.jpg', null],
    ['javascript:alert(1)', null],
    [42, null],
    ['https://static-cdn.jtvnw.net/a/thumb0-320x180.jpg', 'https://static-cdn.jtvnw.net/a/thumb0-640x360.jpg'],
  ])('thumbnail %s -> %s', (raw, expected) => {
    expect(gqlThumbnail(raw)).toBe(expected);
  });

  it('a bad thumbnail keeps the VOD with thumbnail null', () => {
    const r = parseGqlVods(wrap(node({ previewThumbnailURL: 'https://evil.example/x-320x180.jpg' })), 'thelastsafe');
    expect(r.vods[0]).toMatchObject({ id: '123', thumbnail: null });
  });
});

describe('fetchVods prefers Helix when keys exist', () => {
  const helixRoutes = (videos: () => Response | Error): Handler => (url) => {
    if (url.includes('oauth2/token')) return jsonResponse({ access_token: 'tok', expires_in: 3600 });
    if (url.includes('helix/users')) return jsonResponse({ data: [{ id: '1322003751', login: 'thelastsafe' }] });
    if (url.includes('helix/videos')) return videos();
    if (url === GQL_URL) return jsonResponse(GQL_OK);
    return new Error(`unexpected ${url}`);
  };

  it('uses /helix/videos?user_id&type=archive&first=20 with the app token and no GraphQL call', async () => {
    const calls = stubFetch(helixRoutes(() => jsonResponse(HELIX_VIDEOS)));
    const r = await fetchVods('thelastsafe', { env: ENV });
    expect(r.status).toBe('ok');
    expect(r.vods).toHaveLength(2);
    expect(r.vods[0]).toMatchObject({ id: '2940592228', durationSec: 11772, createdAt: '2026-11-25T19:15:14.000Z' });
    expect(r.vods[0]?.thumbnail).toMatch(/thumb0-1280x720\.jpg$/);
    const videos = calls.find((c) => c.url.includes('helix/videos'));
    expect(videos?.url).toBe('https://api.twitch.tv/helix/videos?user_id=1322003751&type=archive&first=20');
    expect((videos?.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(calls.some((c) => c.url === GQL_URL)).toBe(false);
  });

  it('falls back to GraphQL when Helix fails', async () => {
    const calls = stubFetch(helixRoutes(() => jsonResponse({}, 401)));
    const r = await fetchVods('thelastsafe', { env: ENV });
    expect(r.status).toBe('ok');
    expect(r.vods).toHaveLength(3);
    expect(calls.some((c) => c.url === GQL_URL)).toBe(true);
  });

  it('falls back to GraphQL when the token cannot be had or the shape moved', async () => {
    stubFetch((url) => (url.includes('oauth2') ? jsonResponse({}, 500) : url === GQL_URL ? jsonResponse(GQL_OK) : new Error(url)));
    expect((await fetchVods('thelastsafe', { env: ENV })).vods).toHaveLength(3);
    resetVodsCache();
    stubFetch(helixRoutes(() => jsonResponse({ data: 'x' })));
    expect((await fetchVods('thelastsafe', { env: ENV })).vods).toHaveLength(3);
  });

  it('an unknown Helix user is ok and empty', async () => {
    stubFetch((url) => (url.includes('oauth2') ? jsonResponse({ access_token: 't' }) : jsonResponse({ data: [] })));
    expect(await fetchVods('nobody_here', { env: ENV })).toEqual({ status: 'ok', vods: [] });
  });

  it('reports the GraphQL status when both paths fail', async () => {
    stubFetch((url) => (url === GQL_URL ? jsonResponse({}, 429) : jsonResponse({}, 503)));
    expect((await fetchVods('thelastsafe', { env: ENV })).status).toBe('blocked');
  });
});

describe('matchVod', () => {
  const vod = (id: string, createdAt: string): Vod => ({
    id, title: id, createdAt, durationSec: 60, thumbnail: null, preview: null, url: `https://www.twitch.tv/videos/${id}`, login: 'thelastsafe',
  });
  const start = '2026-11-25T18:00:00.000Z';

  it('returns the closest VOD inside -2h / +8h of the start', () => {
    const vods = [vod('far', '2026-11-24T18:00:00Z'), vod('plus3h', '2026-11-25T21:00:00Z'), vod('minus1h', '2026-11-25T17:00:00Z')];
    expect(matchVod(start, vods)?.id).toBe('minus1h');
  });

  it('accepts the window edges and rejects just outside', () => {
    expect(matchVod(start, [vod('edge', '2026-11-25T16:00:00Z')])?.id).toBe('edge');
    expect(matchVod(start, [vod('edge', '2026-11-26T02:00:00Z')])?.id).toBe('edge');
    expect(matchVod(start, [vod('early', '2026-11-25T15:59:59Z')])).toBeNull();
    expect(matchVod(start, [vod('late', '2026-11-26T02:00:01Z')])).toBeNull();
  });

  it('null for a missing or bad start, or no VODs', () => {
    expect(matchVod(null, [vod('a', start)])).toBeNull();
    expect(matchVod('nope', [vod('a', start)])).toBeNull();
    expect(matchVod(start, [])).toBeNull();
  });
});
