// Server-only: attach the matching Twitch archive to each past TLS/BERU event of a tournaments result.
// A VOD failure never degrades the tournaments result: rows simply carry no vod.
import type { Tournament, TournamentVod, TournamentsResult } from './live-types';
import { channelList, type Env } from './live';
import { buildTournaments } from './tournaments-source';
import { fetchVods, vodDelta, type Vod } from './twitch-vods';

const toTournamentVod = (v: Vod): TournamentVod => ({
  url: v.url,
  thumbnail: v.thumbnail,
  title: v.title,
  durationSec: v.durationSec,
});

const wantsVod = (t: Tournament): boolean => t.status === 'finished' && Boolean(t.host);

interface Candidate {
  event: number;
  vod: Vod;
  dist: number;
}

function candidates(past: readonly Tournament[], vods: readonly Vod[]): Candidate[] {
  const out: Candidate[] = [];
  past.forEach((t, event) => {
    if (!wantsVod(t)) return;
    for (const vod of vods) {
      const delta = vodDelta(t.date, vod);
      if (delta !== null) out.push({ event, vod, dist: Math.abs(delta) });
    }
  });
  return out;
}

/**
 * Pure: event index -> its archive. Greedy by smallest |start delta| over every (event, VOD) pair, so one VOD is never
 * attached to two events and each event gets the closest archive still free. Ties keep list order (stable sort).
 */
export function assignVods(past: readonly Tournament[], vods: readonly Vod[]): Map<number, Vod> {
  const pairs = candidates(past, vods).sort((a, b) => a.dist - b.dist);
  const byEvent = new Map<number, Vod>();
  const used = new Set<string>();
  for (const { event, vod } of pairs) {
    if (byEvent.has(event) || used.has(vod.url)) continue;
    byEvent.set(event, vod);
    used.add(vod.url);
  }
  return byEvent;
}

/** Pure: a new result whose past events carry their archive (or null). Upcoming and live rows untouched. */
export function attachPastVods(result: TournamentsResult, vods: readonly Vod[]): TournamentsResult {
  const assigned = assignVods(result.past, vods);
  const past = result.past.map((t, i): Tournament => {
    if (!wantsVod(t)) return t;
    const match = assigned.get(i);
    return { ...t, vod: match ? toTournamentVod(match) : null };
  });
  return { ...result, past };
}

/** Archives from every configured channel (TWITCH_CHANNELS, default thelastsafe); null when none could be read. */
async function channelVods(env: Env): Promise<Vod[] | null> {
  const results = await Promise.all(channelList(env).map((login) => fetchVods(login, { env })));
  const ok = results.filter((r) => r.status === 'ok');
  return ok.length ? ok.flatMap((r) => r.vods) : null;
}

/** Tournaments plus past VODs. Fetches VODs only when there is a past event to match. Never throws. */
export async function buildTournamentsWithVods(env: Env = {}, now: number = Date.now()): Promise<TournamentsResult> {
  const result = await buildTournaments(now);
  if (!result.past.length) return result;
  const vods = await channelVods(env);
  return vods ? attachPastVods(result, vods) : result;
}
