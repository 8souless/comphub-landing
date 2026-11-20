// Server logic for GET /api/live: live Twitch status + last broadcast, and WZLabs tournaments, as one small JSON.
// Uses global fetch only. Every upstream call times out after ~5 s; a failing source gives partial data, never a failed response.
//
// Env (set in the Vercel dashboard, never in these files):
//   TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET  optional. Missing = channels come back with live: null, no error.
//   TWITCH_CHANNELS                         optional, comma-separated logins. Default: thelastsafe.
import prizesJson from '../data/prizes.json';
import type { ChannelStatus, LiveResponse, Prize, TopTeam, Tournament, Tournaments } from './live-types';

export type Env = Record<string, string | undefined>;

const TIMEOUT = 5000;
const WZ = 'https://wzlabs.it';
const LIVE_WINDOW_H = 6; // a started tournament without a winner counts as live for this many hours
const PAST_LIMIT = 6; // most recent finished tournaments returned
const UPCOMING_LIMIT = 6;
const MAX_CHANNELS = 10;
const TOKEN_MARGIN_MS = 60_000;

// ---- Upstream shapes (only the fields we read; everything is treated as untrusted) -------------
interface RawPrize {
  prizePool?: unknown;
  currency?: unknown;
  split?: unknown;
  freeEntry?: unknown;
}
export type PrizeTable = Record<string, RawPrize>;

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
}
interface HelixVideo {
  id: string;
  title?: unknown;
  created_at?: unknown;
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
              `https://api.twitch.tv/helix/videos?user_id=${userId.get(n)}&type=archive&first=1`,
              { headers },
            )
              .then((v) => (v.data && v.data[0]) || null)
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
        lastVod: v && /^\d+$/.test(v.id) ? { id: v.id, title: str(v.title, 200), date: str(v.created_at, 40) } : null,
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

function mapPrize(p: RawPrize | undefined): Prize | null {
  if (!p || p.freeEntry !== true) return null;
  const pool = num(p.prizePool);
  if (pool == null) return null;
  const split = (Array.isArray(p.split) ? (p.split as { place?: unknown; amount?: unknown }[]) : [])
    .filter((s) => Number.isInteger(s.place) && (s.place as number) > 0 && num(s.amount) != null)
    .map((s) => ({ place: s.place as number, amount: s.amount as number }))
    .sort((a, b) => a.place - b.place)
    .slice(0, 10);
  const currency = typeof p.currency === 'string' && /^[A-Z]{3}$/.test(p.currency) ? p.currency : 'EUR';
  return { prizePool: pool, currency, split, freeEntry: true };
}

export function mapTournament(
  t: RawTournament,
  recap: RawRecap | null | undefined,
  prizes: PrizeTable,
  now: number,
): Tournament | null {
  const slug = str(t.slug, 120);
  if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return null;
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
      : standings(t.data && t.data.rows);
  const topTeams: TopTeam[] =
    status === 'upcoming'
      ? []
      : top.slice(0, 3).map((x, i) => ({
          place: i + 1,
          team: x.team as string,
          score: x.score == null ? null : round1(x.score),
        }));
  const out: Tournament = {
    slug,
    name: str(t.title, 120) || slug,
    date: Number.isFinite(start) ? new Date(start).toISOString() : null,
    host: str(t.host, 60),
    status,
    winner,
    topTeams,
    stream: twitchLogin(t.streamUrl),
    url: `${WZ}/tournament/${encodeURIComponent(slug)}`,
  };
  const prize = mapPrize(Object.hasOwn(prizes, slug) ? prizes[slug] : undefined);
  if (prize) out.prize = prize;
  return out;
}

function validPrizes(p: unknown): PrizeTable {
  return p && typeof p === 'object' && !Array.isArray(p) ? (p as PrizeTable) : {};
}

async function tournaments(prizes: PrizeTable): Promise<Tournaments> {
  const [list, recap] = await Promise.all([
    get<{ tournaments?: unknown }>(`${WZ}/api/tournament/virtualize?Start=0&Count=100`).catch(() => null),
    get<{ latest?: RawRecap }>(`${WZ}/api/tournament/recap`).catch(() => null),
  ]);
  const now = Date.now();
  const raw = list && Array.isArray(list.tournaments) ? (list.tournaments as RawTournament[]) : [];
  const items = raw
    .filter((t) => t && !t.isPrivate)
    .map((t) => mapTournament(t, recap && recap.latest, prizes, now))
    .filter((x): x is Tournament => !!x);
  const byPrize = (a: Tournament, b: Tournament) => (b.prize ? 1 : 0) - (a.prize ? 1 : 0); // prize-backed first (stable sort)
  const upcoming = items
    .filter((x) => x.status !== 'finished')
    .sort(
      (a, b) =>
        (a.status === 'live' ? -1 : 0) - (b.status === 'live' ? -1 : 0) || String(a.date).localeCompare(String(b.date)),
    )
    .slice(0, UPCOMING_LIMIT)
    .sort(byPrize);
  const past = items
    .filter((x) => x.status === 'finished')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, PAST_LIMIT)
    .sort(byPrize);
  return { upcoming, past };
}

export async function buildLive(env: Env = process.env, prizes: unknown = prizesJson): Promise<LiveResponse> {
  const table = validPrizes(prizes);
  const [channels, tours] = await Promise.all([
    twitch(env).catch(() => blankChannels(env)),
    tournaments(table).catch(() => ({ upcoming: [], past: [] })),
  ]);
  return { channels, tournaments: tours, updatedAt: new Date().toISOString() };
}

export const emptyLive = (): LiveResponse => ({
  channels: [],
  tournaments: { upcoming: [], past: [] },
  updatedAt: new Date().toISOString(),
});
