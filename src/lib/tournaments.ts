// Pure WZLabs mapping for the tournaments section: filter (BERU + The Last Safe only), derive status,
// shape-check every field. No network here (see tournaments-source.ts). Product rule: never output a
// winner, players, or standings of a finished event; standings only for a live one.
import type {
  LeaderboardRow,
  Tournament,
  TournamentFormat,
  TournamentHost,
  TournamentLists,
  TournamentStatus,
} from './live-types';

export const WZ = 'https://wzlabs.it';
export const LIVE_WINDOW_MS = 6 * 3600_000;
export const UPCOMING_LIMIT = 6;
/** Every past TLS/BERU event the API lists, up to a sane cap: they are the showcase until CompHub's own events start. */
export const PAST_LIMIT = 24;
export const LEADERBOARD_ROWS = 5;

const SLUG_RE = /^[a-z0-9-]+$/i;
const BERU_RE = /beru/i;
const BNC_TITLE_RE = /^bnc\b/i;
const TLS_HOST_RE = /^(tls\b|the ?last ?safe)|\bx\s+tls\b|\btls\s+x\b/i;
const TLS_GROUP_RE = /^tls[_ -]/i;
const TLS_STREAM = 'thelastsafe';

export const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const field = (v: unknown, key: string): unknown => (isRec(v) ? v[key] : undefined);
export const str = (v: unknown, max = 140): string | null =>
  (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '') || null;
export const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export const twitchLogin = (url: unknown): string | null => {
  const m = typeof url === 'string' ? /^https?:\/\/(?:www\.)?twitch\.tv\/([a-z0-9_]{3,25})\/?$/i.exec(url.trim()) : null;
  return m?.[1] ? m[1].toLowerCase() : null;
};

/** BERU first (title, host or group mentions Beru, or a BNC title), then The Last Safe; else null. */
export function hostOf(t: Record<string, unknown>, stream: string | null): TournamentHost | null {
  const title = str(t.title, 120) ?? '';
  const host = str(t.host, 60) ?? '';
  const group = str(t.group, 60) ?? '';
  if (BERU_RE.test(`${title} ${host} ${group}`) || BNC_TITLE_RE.test(title)) return 'BERU';
  if (TLS_HOST_RE.test(host) || TLS_GROUP_RE.test(group) || stream === TLS_STREAM) return 'TLS';
  return null;
}

export function statusOf(start: number, hasWinner: boolean, now: number): TournamentStatus {
  if (start > now) return 'upcoming';
  return !hasWinner && now - start < LIVE_WINDOW_MS ? 'live' : 'finished';
}

function formatOf(t: Record<string, unknown>): TournamentFormat {
  const size = num(t.teamSize);
  const games = num(t.totalGames);
  const target = t.tournamentMode === 1 ? num(t.targetScore) : null;
  return {
    teamSize: size !== null && size > 0 ? Math.floor(size) : null,
    games: games !== null && games > 0 ? Math.floor(games) : null,
    mode: t.tournamentMode === 1 ? 'target-score' : 'placement',
    targetScore: target,
  };
}

/** One raw WZLabs item -> Tournament, or null when it is private, malformed, undated or not BERU/TLS. */
export function mapEvent(raw: unknown, now: number): Tournament | null {
  if (!isRec(raw) || raw.isPrivate === true) return null;
  const slug = str(raw.slug, 120);
  if (!slug || !SLUG_RE.test(slug)) return null;
  const start = typeof raw.startAtUtc === 'string' ? Date.parse(raw.startAtUtc) : NaN;
  if (!Number.isFinite(start)) return null;
  const stream = twitchLogin(raw.streamUrl);
  const host = hostOf(raw, stream);
  if (!host) return null;
  return {
    slug,
    name: str(raw.title, 120) ?? slug,
    date: new Date(start).toISOString(),
    host,
    status: statusOf(start, !!str(raw.winner, 80), now),
    format: formatOf(raw),
    stream,
    url: `${WZ}/tournament/${encodeURIComponent(slug)}`,
    leaderboard: null,
  };
}

const byDate = (a: Tournament, b: Tournament): number => String(a.date).localeCompare(String(b.date));

/** Result of shaping a raw list: lists plus how many items were dropped as malformed (not merely filtered out). */
export interface ShapedList {
  lists: TournamentLists;
  malformed: number;
}

/** Live first, then upcoming by start; at most PAST_LIMIT finished events, newest first, no team info. */
export function shapeList(rawList: unknown, now: number): ShapedList {
  const items: Tournament[] = [];
  let malformed = 0;
  for (const raw of arr(rawList)) {
    if (!isRec(raw)) {
      malformed += 1;
      continue;
    }
    const t = mapEvent(raw, now);
    if (t) items.push(t);
    else if (typeof raw.slug !== 'string' || typeof raw.startAtUtc !== 'string') malformed += 1;
  }
  const upcoming = items
    .filter((x) => x.status !== 'finished')
    .sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || byDate(a, b))
    .slice(0, UPCOMING_LIMIT);
  const past = items
    .filter((x) => x.status === 'finished')
    .sort((a, b) => byDate(b, a))
    .slice(0, PAST_LIMIT);
  return { lists: { upcoming, past }, malformed };
}

/** Top rows of a live event: team score = sum of round totals, sorted descending. Null when nothing usable. */
export function leaderboardOf(detail: unknown): LeaderboardRow[] | null {
  const rows = arr(field(field(detail, 'data'), 'rows'));
  const scored: { team: string; score: number; games: number }[] = [];
  for (const row of rows) {
    if (!isRec(row)) continue;
    const team = str(row.displayTeamName, 40) ?? str(row.teamName, 40);
    if (!team) continue;
    const rounds = arr(row.rounds);
    const score = rounds.reduce<number>((sum, r) => sum + (num(field(r, 'total')) ?? 0), 0);
    scored.push({ team, score, games: rounds.length });
  }
  if (!scored.length) return null;
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, LEADERBOARD_ROWS)
    .map((r, i) => ({ position: i + 1, ...r }));
}
