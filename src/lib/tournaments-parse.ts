// Browser-safe validation of tournament JSON (shared by live-client and tournaments-client).
// Rebuilds every field by hand; unknown keys (winner, players, ...) are dropped, never copied.
import type {
  LeaderboardRow,
  Tournament,
  TournamentFormat,
  TournamentVod,
  TournamentsResult,
  TournamentsState,
} from './live-types';

const LOGIN_RE = /^[a-z0-9_]{1,25}$/;
const STATUSES = ['upcoming', 'live', 'finished'] as const;
const strOrNull = (v: unknown, max = 200): string | null => (typeof v === 'string' && v ? v.slice(0, max) : null);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const parseList = <T>(v: unknown, one: (x: unknown) => T | null): T[] =>
  (Array.isArray(v) ? v : []).map(one).filter((x): x is T => x !== null);

const HOSTS = ['BERU', 'TLS'] as const;
const posInt = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null);

function parseFormat(v: unknown): TournamentFormat {
  const f = isRec(v) ? v : {};
  const target = f.mode === 'target-score';
  return {
    teamSize: posInt(f.teamSize),
    games: posInt(f.games),
    mode: target ? 'target-score' : 'placement',
    targetScore: target ? numOrNull(f.targetScore) : null,
  };
}

function parseRow(v: unknown): LeaderboardRow | null {
  if (!isRec(v) || typeof v.team !== 'string' || !v.team) return null;
  const position = posInt(v.position);
  const score = numOrNull(v.score);
  const games = numOrNull(v.games);
  return position && score !== null && games !== null ? { position, team: v.team.slice(0, 40), score, games } : null;
}

const WZ_ORIGIN = 'https://wzlabs.it';
const WZ_PATH_PREFIX = '/tournament/';
const MAX_URL_LENGTH = 300;

/** Accepts only an https wzlabs.it tournament URL with no credentials; returns the normalised href or ''. */
const safeUrl = (v: unknown): string => {
  if (typeof v !== 'string' || v.length >= MAX_URL_LENGTH) return '';
  try {
    const u = new URL(v);
    const ok = u.origin === WZ_ORIGIN && !u.username && !u.password && u.pathname.startsWith(WZ_PATH_PREFIX);
    return ok ? u.href : '';
  } catch {
    return '';
  }
};

const VOD_URL_RE = /^https:\/\/www\.twitch\.tv\/videos\/\d{1,20}$/;
const THUMB_HOST_RE = /(^|\.)jtvnw\.net$/;

/** https on Twitch's image CDN (*.jtvnw.net), default port, no credentials; else null. */
const safeThumbnail = (v: unknown): string | null => {
  if (typeof v !== 'string' || v.length >= MAX_URL_LENGTH) return null;
  try {
    const u = new URL(v);
    const ok = u.protocol === 'https:' && !u.port && !u.username && !u.password && THUMB_HOST_RE.test(u.hostname);
    return ok ? u.href : null;
  } catch {
    return null;
  }
};

/** A past event's archive: exact twitch.tv/videos/<digits> url, CDN thumbnail, title, duration. */
export function parseTournamentVod(v: unknown): TournamentVod | null {
  if (!isRec(v) || typeof v.url !== 'string' || !VOD_URL_RE.test(v.url)) return null;
  const durationSec = posInt(v.durationSec);
  if (!durationSec) return null;
  return { url: v.url, thumbnail: safeThumbnail(v.thumbnail), title: strOrNull(v.title, 200) ?? '', durationSec };
}

/** No winner or team data is ever read: only name, time, format, stream, (live only) standings, (past only) VOD. */
export function parseTournament(v: unknown): Tournament | null {
  if (!isRec(v) || typeof v.slug !== 'string' || typeof v.name !== 'string') return null;
  const status = STATUSES.find((s) => s === v.status);
  if (!status) return null;
  const stream = strOrNull(v.stream, 25);
  const rows = status === 'live' && Array.isArray(v.leaderboard) ? parseList(v.leaderboard, parseRow) : [];
  const host = HOSTS.find((h) => h === v.host) ?? null;
  return {
    slug: v.slug.slice(0, 120),
    name: v.name.slice(0, 120),
    date: strOrNull(v.date, 40),
    host,
    status,
    format: parseFormat(v.format),
    stream: stream && LOGIN_RE.test(stream) ? stream : null,
    url: safeUrl(v.url),
    leaderboard: rows.length ? rows : null,
    ...(status === 'finished' && host ? { vod: parseTournamentVod(v.vod) } : {}),
  };
}


const RESULT_STATES: readonly TournamentsState[] = ['ok', 'partial', 'empty', 'error'];

/** Validates a /api/tournaments body; null when it is not the expected shape. */
export function parseTournamentsResult(data: unknown): TournamentsResult | null {
  if (!isRec(data)) return null;
  const status = RESULT_STATES.find((s) => s === data.status);
  if (!status) return null;
  return {
    status,
    upcoming: parseList(data.upcoming, parseTournament),
    past: parseList(data.past, parseTournament),
    updatedAt: strOrNull(data.updatedAt, 40) ?? new Date().toISOString(),
  };
}
