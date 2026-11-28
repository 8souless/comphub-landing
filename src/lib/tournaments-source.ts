// Server-only WZLabs fetch for the tournaments section. Global fetch, 5 s timeout, 60 s in-memory cache,
// never throws. Public API, no key. List: virtualize Count=20; slug/{slug} only for a live leaderboard.
import type { Tournament, TournamentsResult } from './live-types';
import { readJsonCapped } from './fetch-json';
import { WZ, arr, field, leaderboardOf, shapeList } from './tournaments';

const TIMEOUT_MS = 5000;
const CACHE_MS = 60_000;
const LIST_COUNT = 20;
const MAX_CACHE_ENTRIES = 8;

const cache = new Map<string, { at: number; value: unknown }>();

export function resetTournamentsCache(): void {
  cache.clear();
}

async function cachedGet(url: string): Promise<unknown> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`upstream ${r.status}`);
  const value: unknown = await readJsonCapped(r);
  if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(url, { at: Date.now(), value });
  return value;
}

/** Attaches standings to live events only; reports whether any detail fetch failed. */
async function withLeaderboards(list: Tournament[]): Promise<{ list: Tournament[]; failed: boolean }> {
  let failed = false;
  const out = await Promise.all(
    list.map(async (t) => {
      if (t.status !== 'live') return t;
      try {
        const detail = await cachedGet(`${WZ}/api/tournament/slug/${encodeURIComponent(t.slug)}`);
        return { ...t, leaderboard: leaderboardOf(detail) };
      } catch {
        failed = true;
        return t;
      }
    }),
  );
  return { list: out, failed };
}

/** status: error = list unreachable; empty = nothing to show; partial = something was dropped or missing. */
export async function buildTournaments(now: number = Date.now()): Promise<TournamentsResult> {
  const updatedAt = new Date(now).toISOString();
  let body: unknown;
  try {
    body = await cachedGet(`${WZ}/api/tournament/virtualize?Start=0&Count=${LIST_COUNT}`);
  } catch {
    return { status: 'error', upcoming: [], past: [], updatedAt };
  }
  const raw = field(body, 'tournaments');
  if (!Array.isArray(raw)) return { status: 'error', upcoming: [], past: [], updatedAt };
  const { lists, malformed } = shapeList(arr(raw), now);
  const { list, failed } = await withLeaderboards(lists.upcoming);
  const empty = !list.length && !lists.past.length;
  const status = empty ? 'empty' : malformed > 0 || failed ? 'partial' : 'ok';
  return { status, upcoming: list, past: lists.past, updatedAt };
}
