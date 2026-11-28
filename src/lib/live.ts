// Server logic for GET /api/live: Twitch live status + last broadcast, and WZLabs tournaments.
// Global fetch only. Every upstream call times out after 5 s; a failing source gives partial data, never a throw.
// Env names (values live in Vercel, never in files): TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, TWITCH_CHANNELS.
import { DEFAULT_CHANNEL, emptyLive } from './live-types';
import type { ChannelStatus, LastVod, LiveResponse } from './live-types';
import { readJsonCapped } from './fetch-json';
import { arr, field, isRec, num, str } from './tournaments';
import { buildTournaments, resetTournamentsCache } from './tournaments-source';

export { DEFAULT_CHANNEL, emptyLive, str };

export type Env = Record<string, string | undefined>;

const TIMEOUT_MS = 5000;
const MAX_CHANNELS = 10;
const TOKEN_MARGIN_MS = 60_000;
const DEFAULT_TOKEN_TTL_S = 3600;
const VOD_LOOKBACK = 2;
const IN_PROGRESS_SLACK_MS = 10 * 60_000;

const get = async (url: string, init: RequestInit = {}): Promise<unknown> => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  return readJsonCapped(r);
};


// ---- channels ---------------------------------------------------------------
export function channelList(env: Env): string[] {
  const raw = (env.TWITCH_CHANNELS || '').trim() || DEFAULT_CHANNEL;
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9_]{1,25}$/.test(s));
  const unique = [...new Set(list)].slice(0, MAX_CHANNELS);
  return unique.length ? unique : [DEFAULT_CHANNEL];
}

const blankChannels = (env: Env): ChannelStatus[] =>
  channelList(env).map((name) => ({ name, live: null, title: null, viewers: null, lastVod: null }));

// ---- Twitch app token (client credentials), cached with a safety margin ---------------
let token: { value: string; exp: number } | null = null;
/** The token request in flight, shared by every concurrent caller (one POST, not one per channel or VOD read). */
let pendingToken: Promise<string> | null = null;

export function resetTokenCache(): void {
  token = null;
  pendingToken = null;
  resetTournamentsCache(); // test hook: one reset for every in-memory cache
}

/** Drops a possibly bad token; the next call gets a new one. */
export function invalidateAppToken(): void {
  token = null;
}

async function requestToken(id: string, secret: string): Promise<string> {
  const body = new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' });
  const r = await get('https://id.twitch.tv/oauth2/token', { method: 'POST', body });
  const value = str(field(r, 'access_token'), 200);
  if (!value) throw new Error('no token');
  const ttl = num(field(r, 'expires_in')) || DEFAULT_TOKEN_TTL_S;
  token = { value, exp: Date.now() + ttl * 1000 };
  return value;
}

/** Shared with twitch-vods.ts: one cached app token for every Helix call; concurrent misses share one request. */
export function appToken(id: string, secret: string): Promise<string> {
  if (token && token.exp > Date.now() + TOKEN_MARGIN_MS) return Promise.resolve(token.value);
  if (pendingToken) return pendingToken;
  const pending: Promise<string> = requestToken(id, secret).finally(() => {
    if (pendingToken === pending) pendingToken = null;
  });
  pendingToken = pending;
  return pending;
}

/** "3h2m1s" -> seconds; null for anything else. */
export function parseDuration(v: unknown): number | null {
  if (typeof v !== 'string') return null;
  const m = /^(?:(\d{1,4})h)?(?:(\d{1,2})m)?(?:(\d{1,2})s)?$/.exec(v.trim());
  if (!m) return null;
  const sec = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return sec > 0 ? sec : null;
}

/** Twitch thumbnail template -> sized https URL on Twitch's CDN; null otherwise. */
export function vodThumbnail(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const sized = v.trim().replace(/%\{width\}/g, '1280').replace(/%\{height\}/g, '720');
    const u = new URL(sized);
    if (u.protocol !== 'https:' || !/(^|\.)jtvnw\.net$/.test(u.hostname)) return null;
    return /_404|404_processing|%7B/i.test(u.pathname) ? null : u.href;
  } catch {
    return null;
  }
}

/** The last finished archive; skips one that belongs to the broadcast running now. */
function pickVod(videos: unknown[], liveStartedAt: unknown): LastVod | null {
  const start = typeof liveStartedAt === 'string' ? Date.parse(liveStartedAt) : NaN;
  for (const v of videos) {
    if (!isRec(v) || typeof v.id !== 'string' || !/^\d{1,20}$/.test(v.id)) continue;
    const created = typeof v.created_at === 'string' ? Date.parse(v.created_at) : NaN;
    if (Number.isFinite(start) && created >= start - IN_PROGRESS_SLACK_MS) continue;
    return {
      id: v.id,
      title: str(v.title, 200),
      date: str(v.created_at, 40),
      duration: parseDuration(v.duration),
      thumbnail: vodThumbnail(v.thumbnail_url),
    };
  }
  return null;
}

function indexUsers(users: unknown): Map<string, string> {
  const map = new Map<string, string>();
  for (const u of arr(field(users, 'data'))) {
    if (isRec(u) && typeof u.login === 'string' && typeof u.id === 'string' && /^\d+$/.test(u.id))
      map.set(u.login.toLowerCase(), u.id);
  }
  return map;
}

function indexStreams(streams: unknown): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>();
  for (const s of arr(field(streams, 'data'))) {
    if (isRec(s) && s.type === 'live' && typeof s.user_login === 'string') map.set(s.user_login.toLowerCase(), s);
  }
  return map;
}

async function lastVod(uid: string | undefined, startedAt: unknown, headers: HeadersInit): Promise<LastVod | null> {
  if (!uid) return null;
  try {
    const url = `https://api.twitch.tv/helix/videos?user_id=${uid}&type=archive&first=${VOD_LOOKBACK}`;
    return pickVod(arr(field(await get(url, { headers }), 'data')), startedAt);
  } catch {
    return null;
  }
}

async function twitch(env: Env): Promise<ChannelStatus[]> {
  const names = channelList(env);
  const blank = blankChannels(env);
  const id = env.TWITCH_CLIENT_ID;
  const secret = env.TWITCH_CLIENT_SECRET;
  if (!id || !secret) return blank;
  try {
    const headers = { 'Client-Id': id, Authorization: `Bearer ${await appToken(id, secret)}` };
    const q = (key: string) => names.map((n) => `${key}=${encodeURIComponent(n)}`).join('&');
    const [users, streams] = await Promise.all([
      get(`https://api.twitch.tv/helix/users?${q('login')}`, { headers }),
      get(`https://api.twitch.tv/helix/streams?${q('user_login')}`, { headers }),
    ]);
    const userId = indexUsers(users);
    const live = indexStreams(streams);
    const vods = await Promise.all(names.map((n) => lastVod(userId.get(n), live.get(n)?.started_at, headers)));
    return names.map((name, i) => {
      const s = live.get(name);
      return {
        name,
        live: userId.has(name) ? !!s : null,
        title: s ? str(s.title, 200) : null,
        viewers: s ? num(s.viewer_count) : null,
        lastVod: vods[i] ?? null,
      };
    });
  } catch {
    invalidateAppToken();
    return blank;
  }
}

// ---- WZLabs: mapping and caching live in tournaments.ts / tournaments-source.ts -----------------
async function tournaments(): Promise<LiveResponse['tournaments'] | null> {
  const r = await buildTournaments();
  return r.status === 'error' ? null : { upcoming: r.upcoming, past: r.past };
}

/** Never throws: each source that fails contributes its empty value; degraded = nothing at all could be read. */
export async function buildLive(env: Env = {}): Promise<LiveResponse> {
  const [channels, tours] = await Promise.all([
    twitch(env).catch(() => blankChannels(env)),
    tournaments().catch(() => null),
  ]);
  const tournamentsFailed = tours === null;
  const degraded = tournamentsFailed && channels.every((c) => c.live === null);
  return { channels, tournaments: tours ?? { upcoming: [], past: [] }, updatedAt: new Date().toISOString(), degraded };
}
