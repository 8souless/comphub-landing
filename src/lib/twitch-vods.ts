// Server-only list of a channel's past broadcasts (Twitch archives) that needs NO API keys: the same public
// GraphQL read twitch.tv's own /videos page makes, learned with api-anything (docs/research/twitch-vods.md).
// When TWITCH_CLIENT_ID + TWITCH_CLIENT_SECRET exist the official Helix API is preferred, GraphQL is the fallback.
// Plain fetch, 5 s timeout, 1 MB body cap, 10 min in-memory cache per login. Never throws: failures are classified.
import { readJsonCapped } from './fetch-json';
import { safeStoryboard } from './storyboard';
import { appToken, invalidateAppToken, parseDuration, vodThumbnail, type Env } from './live';
import { arr, field, isRec, str } from './tournaments';

export type VodsStatus = 'ok' | 'blocked' | 'changed' | 'error';
export type VodsFailure = Exclude<VodsStatus, 'ok'>;

export interface Vod {
  id: string;
  title: string;
  /** Broadcast start, ISO UTC. */
  createdAt: string;
  durationSec: number;
  /** https *.jtvnw.net, sized 640x360 (GraphQL) or 1280x720 (Helix); null while Twitch is still processing it. */
  thumbnail: string | null;
  /** Storyboard strip (GraphQL animatedPreviewURL, src/lib/storyboard.ts); null from Helix or when missing. */
  preview: string | null;
  url: string;
  login: string;
}

export interface VodsResult {
  status: VodsStatus;
  vods: Vod[];
}

export interface FetchVodsOptions {
  env?: Env;
  /** Clock for the cache (tests). */
  now?: number;
}

export const GQL_URL = 'https://gql.twitch.tv/gql';
/** The Client-Id twitch.tv's own web player sends to everyone; public, not a secret. */
export const PUBLIC_WEB_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
export const VIDEOS_QUERY = {
  name: 'FilterableVideoTower_Videos',
  sha256: '67004f7881e65c297936f32c75246470629557a393788fb5a69d6d9a25a8fd5f',
} as const;

const HELIX = 'https://api.twitch.tv/helix';
const TIMEOUT_MS = 5000;
const VOD_LIMIT = 20;
const CACHE_OK_MS = 10 * 60_000;
const CACHE_FAIL_MS = 60_000;
const MAX_CACHE_ENTRIES = 16;
const MAX_DURATION_SEC = 48 * 3600;
const MATCH_BEFORE_MS = 2 * 3600_000;
const MATCH_AFTER_MS = 8 * 3600_000;
const LOGIN_RE = /^[a-z0-9_]{1,25}$/;
const VOD_ID_RE = /^\d{1,20}$/;
const USER_ID_RE = /^\d{1,20}$/;
const SIZED_THUMB_RE = /-(?:640x360|1280x720)\.(?:jpe?g|png|webp)$/i;
const GQL_THUMB_SIZE_RE = /-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp))$/i;
const BLOCKED_HTTP = new Set([401, 403, 429]);

const fail = (status: VodsFailure): VodsResult => ({ status, vods: [] });
const copy = (r: VodsResult): VodsResult => ({ status: r.status, vods: r.vods.map((v) => ({ ...v })) });
const notNull = <T>(v: T | null): v is T => v !== null;

// ---- one classified upstream read -----------------------------------------------------------
type Read = { status: 'ok'; body: unknown } | { status: VodsFailure };

const isHtml = (r: Response): boolean => /text\/html/i.test(r.headers?.get?.('content-type') ?? '');

/** 401/403/429 or an HTML (challenge) page = blocked; unparseable JSON = changed; timeout, 5xx, too big = error. */
async function readJson(url: string, init: RequestInit): Promise<Read> {
  let r: Response;
  try {
    r = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    return { status: 'error' };
  }
  if (BLOCKED_HTTP.has(r.status) || isHtml(r)) return { status: 'blocked' };
  if (!r.ok) return { status: 'error' };
  try {
    return { status: 'ok', body: await readJsonCapped(r) };
  } catch (e) {
    return { status: e instanceof SyntaxError ? 'changed' : 'error' };
  }
}

// ---- validation shared by both sources ------------------------------------------------------
interface RawVod {
  id: unknown;
  title: unknown;
  createdAt: unknown;
  durationSec: number | null;
  thumbnail: string | null;
  preview?: string | null;
}

const seconds = (v: unknown): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= MAX_DURATION_SEC ? v : null;

/** Only a CDN thumbnail at one of the two sizes we render; vodThumbnail does the https + jtvnw.net check. */
const sizedOnly = (url: string | null): string | null => (url && SIZED_THUMB_RE.test(new URL(url).pathname) ? url : null);

/** GraphQL gives a 320x180 preview: ask the same CDN path for 640x360. */
export function gqlThumbnail(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  return sizedOnly(vodThumbnail(v.trim().replace(GQL_THUMB_SIZE_RE, '-640x360$1')));
}

function toVod(raw: RawVod, login: string): Vod | null {
  if (typeof raw.id !== 'string' || !VOD_ID_RE.test(raw.id) || raw.durationSec === null) return null;
  const ms = typeof raw.createdAt === 'string' ? Date.parse(raw.createdAt) : NaN;
  if (!Number.isFinite(ms)) return null;
  return {
    id: raw.id,
    title: str(raw.title, 200) ?? '',
    createdAt: new Date(ms).toISOString(),
    durationSec: raw.durationSec,
    thumbnail: raw.thumbnail,
    preview: raw.preview ?? null,
    url: `https://www.twitch.tv/videos/${raw.id}`,
    login,
  };
}

/** Some items valid = ok; items present but none valid = the shape moved. */
function listResult(items: unknown[], one: (x: unknown) => Vod | null): VodsResult {
  const vods = items.map(one).filter(notNull);
  return items.length && !vods.length ? fail('changed') : { status: 'ok', vods };
}

// ---- GraphQL (no keys) ----------------------------------------------------------------------
function gqlRequest(login: string): RequestInit {
  const body = {
    operationName: VIDEOS_QUERY.name,
    variables: { includePreviewBlur: false, limit: VOD_LIMIT, channelOwnerLogin: login, broadcastType: 'ARCHIVE', videoSort: 'TIME' },
    extensions: { persistedQuery: { version: 1, sha256Hash: VIDEOS_QUERY.sha256 } },
  };
  return {
    method: 'POST',
    headers: { 'Client-Id': PUBLIC_WEB_CLIENT_ID, 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(body),
  };
}

/** Integrity / rate limit = blocked; unknown persisted query = changed (Twitch rotated the hash); else error. */
function gqlErrorStatus(errors: unknown[]): VodsFailure {
  const text = errors.map((e) => String(field(e, 'message') ?? '')).join(' ');
  if (/integrity|rate.?limit|too many/i.test(text)) return 'blocked';
  return /persisted.?query/i.test(text) ? 'changed' : 'error';
}

const gqlVod = (login: string) => (edge: unknown): Vod | null => {
  const node = field(edge, 'node');
  return toVod(
    {
      id: field(node, 'id'),
      title: field(node, 'title'),
      createdAt: field(node, 'publishedAt'),
      durationSec: seconds(field(node, 'lengthSeconds')),
      thumbnail: gqlThumbnail(field(node, 'previewThumbnailURL')),
      preview: safeStoryboard(field(node, 'animatedPreviewURL')),
    },
    login,
  );
};

/** data.user.videos.edges[].node -> Vods. An unknown channel (user null) is ok and empty. */
export function parseGqlVods(body: unknown, login: string): VodsResult {
  const errors = arr(field(body, 'errors'));
  if (errors.length) return fail(gqlErrorStatus(errors));
  const data = field(body, 'data');
  if (!isRec(data) || !('user' in data)) return fail('changed');
  if (data.user === null) return { status: 'ok', vods: [] };
  const edges = field(field(data.user, 'videos'), 'edges');
  return Array.isArray(edges) ? listResult(edges, gqlVod(login)) : fail('changed');
}

async function fetchGql(login: string): Promise<VodsResult> {
  const read = await readJson(GQL_URL, gqlRequest(login));
  return read.status === 'ok' ? parseGqlVods(read.body, login) : fail(read.status);
}

// ---- Helix (official, needs keys) -----------------------------------------------------------
const helixVod = (login: string) => (v: unknown): Vod | null =>
  isRec(v)
    ? toVod(
        {
          id: v.id,
          title: v.title,
          createdAt: v.created_at,
          durationSec: seconds(parseDuration(v.duration)),
          thumbnail: sizedOnly(vodThumbnail(v.thumbnail_url)),
        },
        login,
      )
    : null;

/** undefined = shape moved; null = no such user. */
function helixUserId(body: unknown): string | null | undefined {
  const data = field(body, 'data');
  if (!Array.isArray(data)) return undefined;
  if (!data.length) return null;
  const id = field(data[0], 'id');
  return typeof id === 'string' && USER_ID_RE.test(id) ? id : undefined;
}

function helixFailure(status: VodsFailure): VodsResult {
  if (status === 'blocked') invalidateAppToken();
  return fail(status);
}

async function fetchHelix(login: string, clientId: string, secret: string): Promise<VodsResult> {
  let headers: Record<string, string>;
  try {
    headers = { 'Client-Id': clientId, Authorization: `Bearer ${await appToken(clientId, secret)}` };
  } catch {
    return fail('error');
  }
  const users = await readJson(`${HELIX}/users?login=${encodeURIComponent(login)}`, { headers });
  if (users.status !== 'ok') return helixFailure(users.status);
  const uid = helixUserId(users.body);
  if (uid === undefined) return fail('changed');
  if (uid === null) return { status: 'ok', vods: [] };
  const videos = await readJson(`${HELIX}/videos?user_id=${uid}&type=archive&first=${VOD_LIMIT}`, { headers });
  if (videos.status !== 'ok') return helixFailure(videos.status);
  const data = field(videos.body, 'data');
  return Array.isArray(data) ? listResult(data, helixVod(login)) : fail('changed');
}

// ---- cache + entry point --------------------------------------------------------------------
const cache = new Map<string, { at: number; ttl: number; value: VodsResult }>();
/** Loads in flight per login: concurrent misses share one upstream read. */
const inflight = new Map<string, Promise<VodsResult>>();

export function resetVodsCache(): void {
  cache.clear();
  inflight.clear();
}

function remember(login: string, value: VodsResult, now: number): void {
  if (!cache.has(login) && cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(login, { at: now, ttl: value.status === 'ok' ? CACHE_OK_MS : CACHE_FAIL_MS, value });
}

async function loadVods(login: string, env: Env): Promise<VodsResult> {
  const id = env.TWITCH_CLIENT_ID;
  const secret = env.TWITCH_CLIENT_SECRET;
  if (id && secret) {
    const helix = await fetchHelix(login, id, secret);
    if (helix.status === 'ok') return helix;
  }
  return fetchGql(login);
}

/** Load, then stamp the cache with the time the load finished (so a slow read does not shorten its own TTL). */
async function loadAndRemember(login: string, opts: FetchVodsOptions): Promise<VodsResult> {
  const value = await loadVods(login, opts.env ?? {}).catch((): VodsResult => fail('error'));
  remember(login, value, opts.now ?? Date.now());
  return value;
}

/** A channel's recent archives, newest first. Invalid login = error with no request. Never throws. */
export async function fetchVods(login: string, opts: FetchVodsOptions = {}): Promise<VodsResult> {
  const name = typeof login === 'string' ? login.trim().toLowerCase() : '';
  if (!LOGIN_RE.test(name)) return fail('error');
  const hit = cache.get(name);
  if (hit && (opts.now ?? Date.now()) - hit.at < hit.ttl) return copy(hit.value);
  let pending = inflight.get(name);
  if (!pending) {
    pending = loadAndRemember(name, opts).finally(() => inflight.delete(name));
    inflight.set(name, pending);
  }
  return copy(await pending);
}

/** Ms from a tournament start to a VOD start when inside the -2 h / +8 h match window; else null. */
export function vodDelta(tournamentStartIso: string | null, vod: Vod): number | null {
  const start = tournamentStartIso ? Date.parse(tournamentStartIso) : NaN;
  const delta = Date.parse(vod.createdAt) - start;
  if (!Number.isFinite(delta)) return null;
  return delta >= -MATCH_BEFORE_MS && delta <= MATCH_AFTER_MS ? delta : null;
}

/** The archive that started closest to a tournament start, within -2 h / +8 h of it; else null. */
export function matchVod(tournamentStartIso: string | null, vods: readonly Vod[]): Vod | null {
  let best: { vod: Vod; dist: number } | null = null;
  for (const vod of vods) {
    const delta = vodDelta(tournamentStartIso, vod);
    if (delta !== null && (!best || Math.abs(delta) < best.dist)) best = { vod, dist: Math.abs(delta) };
  }
  return best?.vod ?? null;
}
