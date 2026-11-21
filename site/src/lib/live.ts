// Server logic for GET /api/live: live Twitch status + last broadcast, the tournament platform's events and the
// newest official Warzone headlines (src/lib/warzone-news.ts), as one small JSON.
// Uses global fetch only. Every upstream call times out after ~5 s; a failing source gives partial data, never a failed response.
//
// Env (set in the Vercel dashboard, never in these files):
//   TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET  optional. Missing = channels come back with live: null, no error.
//   TWITCH_CHANNELS                         optional, comma-separated logins. Default: thelastsafe.
import type { ChannelStatus, Circuit, LiveResponse, TopTeam, Tournament, Tournaments } from './live-types';
import { warzoneNews } from './warzone-news';

export type Env = Record<string, string | undefined>;

const TIMEOUT = 5000;
const WZ = 'https://wzlabs.it';
const LIVE_WINDOW_H = 6; // a started tournament without a winner counts as live for this many hours
const PAST_PER_CIRCUIT = 6; // most recent finished tournaments returned per circuit, so each filter has a full board
const UPCOMING_LIMIT = 6;
const MAX_CHANNELS = 10;
const TOKEN_MARGIN_MS = 60_000;
const VOD_LOOKBACK = 2; // the newest archive may be the broadcast still running; the one before it is the last finished one
const IN_PROGRESS_SLACK_MS = 10 * 60_000; // an archive created this close to (or after) the stream start belongs to it
const THUMB_W = 1280;
const THUMB_H = 720;

// ---- Upstream shapes (only the fields we read; everything is treated as untrusted) -------------
interface RawRound {
  total?: unknown;
  extraScore?: unknown;
}
interface RawRow {
  displayTeamName?: unknown;
  teamName?: unknown;
  rounds?: RawRound[];
}
interface RawTournament {
  slug?: unknown;
  title?: unknown;
  startAtUtc?: unknown;
  winner?: unknown;
  host?: unknown;
  streamUrl?: unknown;
  isPrivate?: unknown;
  group?: unknown;
  teamSize?: unknown;
  totalGames?: unknown;
  matchPoint?: unknown;
  data?: { rows?: unknown };
}
interface RawRecap {
  slug?: unknown;
  topTeams?: { displayTeamName?: unknown; teamName?: unknown; totalScore?: unknown }[];
}

const get = async <R>(url: string, init: RequestInit = {}): Promise<R> => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) });
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return (await r.json()) as R;
};
const str = (v: unknown, max = 140): string | null =>
  (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '') || null;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// ---- Twitch (Helix, app access token via client credentials) ------------------
let token: { value: string; exp: number } | null = null; // reused while the function instance stays warm

/** Test hook: forget the cached Twitch app token. */
export function resetTokenCache(): void {
  token = null;
}

async function appToken(id: string, secret: string): Promise<string> {
  if (token && token.exp > Date.now() + TOKEN_MARGIN_MS) return token.value;
  const body = new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' });
  const r = await get<{ access_token: string; expires_in?: number }>('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    body,
  });
  token = { value: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 };
  return token.value;
}

export function channelList(env: Env = process.env): string[] {
  const list = String(env.TWITCH_CHANNELS || 'thelastsafe')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9_]{3,25}$/.test(s));
  return [...new Set(list)].slice(0, MAX_CHANNELS);
}

const blankChannels = (env: Env): ChannelStatus[] =>
  channelList(env).map((name) => ({ name, live: null, title: null, viewers: null, lastVod: null }));

interface HelixUser {
  id: string;
  login: string;
}
interface HelixStream {
  user_login: string;
  type: string;
  title?: unknown;
  viewer_count?: unknown;
  started_at?: unknown;
}
interface HelixVideo {
  id: string;
  title?: unknown;
  created_at?: unknown;
  duration?: unknown;
  thumbnail_url?: unknown;
}

/** Twitch video duration ("3h2m1s", "45m", "12s") in seconds; null for anything else. */
export function parseDuration(v: unknown): number | null {
  if (typeof v !== 'string') return null;
  const m = /^(?:(\d{1,4})h)?(?:(\d{1,2})m)?(?:(\d{1,2})s)?$/.exec(v.trim());
  if (!m) return null;
  const sec = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return sec > 0 ? sec : null;
}

/** Twitch VOD thumbnail template -> a sized https URL on Twitch's CDN; null when missing, processing or off-CDN. */
export function vodThumbnail(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  const sized = v
    .trim()
    .replace(/%\{width\}/g, String(THUMB_W))
    .replace(/%\{height\}/g, String(THUMB_H));
  let u: URL;
  try {
    u = new URL(sized);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || !/(^|\.)jtvnw\.net$/.test(u.hostname)) return null;
  if (/_404|404_processing|%7B/i.test(u.pathname)) return null;
  return u.href;
}

/** The last finished archive: skips one that belongs to the broadcast running now (created at or after its start). */
export function pickLastVod(videos: readonly HelixVideo[], liveStartedAt: unknown): HelixVideo | null {
  const start = typeof liveStartedAt === 'string' ? Date.parse(liveStartedAt) : NaN;
  const finished = (v: HelixVideo) =>
    !Number.isFinite(start) || !(Date.parse(String(v.created_at)) >= start - IN_PROGRESS_SLACK_MS);
  return videos.find((v) => v && /^\d+$/.test(String(v.id)) && finished(v)) || null;
}

async function twitch(env: Env): Promise<ChannelStatus[]> {
  const names = channelList(env);
  const blank = blankChannels(env);
  const id = env.TWITCH_CLIENT_ID,
    secret = env.TWITCH_CLIENT_SECRET;
  if (!id || !secret) return blank;
  try {
    const headers = { 'Client-Id': id, Authorization: `Bearer ${await appToken(id, secret)}` };
    const q = (key: string) => names.map((n) => `${key}=${encodeURIComponent(n)}`).join('&');
    const [users, streams] = await Promise.all([
      get<{ data?: HelixUser[] }>(`https://api.twitch.tv/helix/users?${q('login')}`, { headers }),
      get<{ data?: HelixStream[] }>(`https://api.twitch.tv/helix/streams?${q('user_login')}`, { headers }),
    ]);
    const userId = new Map((users.data || []).map((u) => [u.login.toLowerCase(), u.id]));
    const live = new Map(
      (streams.data || []).filter((s) => s.type === 'live').map((s) => [s.user_login.toLowerCase(), s]),
    );
    const vods = await Promise.all(
      names.map((n) =>
        !userId.has(n)
          ? null
          : get<{ data?: HelixVideo[] }>(
              `https://api.twitch.tv/helix/videos?user_id=${userId.get(n)}&type=archive&first=${VOD_LOOKBACK}`,
              { headers },
            )
              .then((v) => pickLastVod(Array.isArray(v.data) ? v.data : [], live.get(n)?.started_at))
              .catch(() => null),
      ),
    );
    return names.map((name, i) => {
      const s = live.get(name),
        v = vods[i];
      return {
        name,
        live: userId.has(name) ? !!s : null,
        title: s ? str(s.title, 200) : null,
        viewers: s ? num(s.viewer_count) : null,
        lastVod: v
          ? {
              id: String(v.id),
              title: str(v.title, 200),
              date: str(v.created_at, 40),
              duration: parseDuration(v.duration),
              thumbnail: vodThumbnail(v.thumbnail_url),
            }
          : null,
      };
    });
  } catch {
    token = null; // drop a possibly bad token; next request gets a new one
    return blank;
  }
}

// ---- WZLabs (public, undocumented API; no CORS, so it is fetched here) ---------
const twitchLogin = (url: unknown): string | null => {
  const m = typeof url === 'string' && /^https?:\/\/(?:www\.)?twitch\.tv\/([a-z0-9_]{3,25})\/?$/i.exec(url.trim());
  return m && m[1] ? m[1].toLowerCase() : null; // placeholder junk like "..", "00", "Aaa" -> null
};

// Standings from the raw rows (sum of round totals); WZLabs' own recap is used when it covers the tournament.
const standings = (rows: unknown): { team: string; score: number }[] =>
  (Array.isArray(rows) ? (rows as RawRow[]) : [])
    .map((r) => ({
      team: str(r.displayTeamName || r.teamName, 80),
      score: (r.rounds || []).reduce((a, x) => a + (num(x.total) || 0) + (num(x.extraScore) || 0), 0),
    }))
    .filter((r): r is { team: string; score: number } => !!r.team && r.score > 0)
    .sort((a, b) => b.score - a.score);

const round1 = (n: number): number => Math.round(n * 10) / 10;

const TLS_NAME = 'The Last Safe';
const TLS_ALIASES = new Set(['tls', 'thelastsafe']);

/** WZLabs hosts are typed by hand: "TLS", "TheLastSafe", "the last safe" all become "The Last Safe". */
export function normaliseHost(v: unknown): string | null {
  const host = str(v, 60);
  if (!host) return null;
  return TLS_ALIASES.has(host.toLowerCase().replace(/[\s_.-]+/g, '')) ? TLS_NAME : host;
}

const squash = (v: unknown): string => (str(v, 80) || '').toLowerCase().replace(/[\s_.-]+/g, '');

/**
 * Which of The Last Safe's circuits an event belongs to, or null for any other circuit. Groups, hosts and titles are
 * typed by hand, so all three are read; Beru wins first (BNC days and Beru scrims are sometimes hosted as "TLS").
 */
export function circuitOf(t: Pick<RawTournament, 'group' | 'host' | 'title'>): Circuit | null {
  const group = squash(t.group),
    host = squash(t.host),
    title = squash(t.title);
  if (group.startsWith('beru') || host === 'beru' || title.includes('beru') || title.startsWith('bnc')) return 'beru';
  if (group.startsWith('tls') || TLS_ALIASES.has(host) || /^(tls|thelastsafe)x/.test(host)) return 'tls';
  return null;
}

/** A whole number in [min, max], or null. */
const count = (v: unknown, min: number, max: number): number | null => {
  const n = num(v);
  return n != null && Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** An event of one of the two circuits, shaped for the page; null when its slug is unsafe or its circuit is another. */
export function mapTournament(t: RawTournament, recap: RawRecap | null | undefined, now: number): Tournament | null {
  const slug = str(t.slug, 120);
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return null;
  const circuit = circuitOf(t);
  if (!circuit) return null;
  const rows = t.data && Array.isArray(t.data.rows) ? t.data.rows : null;
  const start = typeof t.startAtUtc === 'string' ? Date.parse(t.startAtUtc) : NaN;
  const winner = str(t.winner, 80);
  const status =
    !Number.isFinite(start) || start > now
      ? 'upcoming'
      : !winner && now - start < LIVE_WINDOW_H * 3600_000
        ? 'live'
        : 'finished';
  const top: { team: string | null; score: number | null }[] =
    recap && recap.slug === slug && Array.isArray(recap.topTeams)
      ? recap.topTeams
          .map((x) => ({ team: str(x.displayTeamName || x.teamName, 80), score: num(x.totalScore) }))
          .filter((x) => x.team)
      : standings(rows);
  const topTeams: TopTeam[] =
    status === 'upcoming'
      ? []
      : top.slice(0, 3).map((x, i) => ({
          place: i + 1,
          team: x.team as string,
          score: x.score == null ? null : round1(x.score),
        }));
  return {
    slug,
    name: str(t.title, 120) || slug,
    date: Number.isFinite(start) ? new Date(start).toISOString() : null,
    host: normaliseHost(t.host),
    status,
    winner,
    topTeams,
    stream: twitchLogin(t.streamUrl),
    url: `${WZ}/tournament/${encodeURIComponent(slug)}`,
    circuit,
    teamSize: count(t.teamSize, 1, 4),
    games: count(t.totalGames, 1, 50),
    teams: rows && rows.length ? count(rows.length, 1, 300) : null,
    matchPoint: count(t.matchPoint, 1, 1000),
  };
}

async function tournaments(): Promise<Tournaments> {
  const [list, recap] = await Promise.all([
    get<{ tournaments?: unknown }>(`${WZ}/api/tournament/virtualize?Start=0&Count=100`).catch(() => null),
    get<{ latest?: RawRecap }>(`${WZ}/api/tournament/recap`).catch(() => null),
  ]);
  const now = Date.now();
  const raw = list && Array.isArray(list.tournaments) ? (list.tournaments as RawTournament[]) : [];
  const items = raw
    .filter((t) => t && !t.isPrivate)
    .map((t) => mapTournament(t, recap && recap.latest, now))
    .filter((x): x is Tournament => !!x);
  const upcoming = items
    .filter((x) => x.status !== 'finished')
    .sort(
      (a, b) =>
        (a.status === 'live' ? -1 : 0) - (b.status === 'live' ? -1 : 0) || String(a.date).localeCompare(String(b.date)),
    )
    .slice(0, UPCOMING_LIMIT);
  const newestFirst = (a: Tournament, b: Tournament) => String(b.date).localeCompare(String(a.date));
  const finished = items.filter((x) => x.status === 'finished').sort(newestFirst);
  const past = (['tls', 'beru'] as const)
    .flatMap((c) => finished.filter((x) => x.circuit === c).slice(0, PAST_PER_CIRCUIT))
    .sort(newestFirst);
  return { upcoming, past };
}

export async function buildLive(env: Env = process.env): Promise<LiveResponse> {
  const [channels, tours, news] = await Promise.all([
    twitch(env).catch(() => blankChannels(env)),
    tournaments().catch(() => ({ upcoming: [], past: [] })),
    warzoneNews().catch(() => []),
  ]);
  return { channels, tournaments: tours, news, updatedAt: new Date().toISOString() };
}

export const emptyLive = (): LiveResponse => ({
  channels: [],
  tournaments: { upcoming: [], past: [] },
  news: [],
  updatedAt: new Date().toISOString(),
});
