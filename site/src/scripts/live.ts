// Live status and last broadcast from /api/live, for The Last Safe's channel (the first in CONFIG.channels).
// Feeds the monitor section (src/scripts/last-broadcast.ts), the tournament board (src/scripts/tournaments.ts) and the
// Warzone updates (src/scripts/updates.ts).
import type { ChannelStatus, LiveResponse } from '../lib/live-types';
import { CONFIG, mainChannel } from './config';
import { renderLastBroadcast } from './last-broadcast';
import { liveStateOf } from './live-screen';
import { takeTournaments } from './tournaments';
import { takeNews } from './updates';

let liveData: Partial<LiveResponse> | null = null;

const mainData = (): ChannelStatus | null =>
  ((liveData && Array.isArray(liveData.channels) ? liveData.channels : []) as ChannelStatus[]).find(
    (c) => c && c.name === mainChannel,
  ) || null;

/** Draws everything that depends on live data. Safe to call again (new data, language change). */
export function renderLive(): void {
  const main = mainData();
  renderLastBroadcast(main, liveStateOf(main?.live));
}

function takeLive(d: unknown): void {
  if (!d || typeof d !== 'object') return;
  liveData = d as Partial<LiveResponse>;
  takeTournaments(liveData.tournaments);
  takeNews(liveData.news);
  renderLive();
}

/** One request to /api/live. If it fails (e.g. plain static preview), the page keeps its neutral copy. */
export function fetchLive(): void {
  if (!CONFIG.liveApi || location.protocol === 'file:') return;
  fetch(CONFIG.liveApi, { headers: { accept: 'application/json' } })
    .then((r) => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null))
    .then(takeLive)
    .catch(() => {
      // network/API failure: keep the neutral state on purpose
    });
}
