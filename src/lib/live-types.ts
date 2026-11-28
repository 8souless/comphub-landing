// Shapes of GET /api/live (docs/CONTRACTS.md). Shared by the server logic and the browser module.
export interface LastVod {
  id: string;
  title: string | null;
  date: string | null;
  duration: number | null;
  thumbnail: string | null;
}
export interface ChannelStatus {
  name: string;
  live: boolean | null;
  title: string | null;
  viewers: number | null;
  lastVod: LastVod | null;
}
export type TournamentStatus = 'upcoming' | 'live' | 'finished';
export type TournamentHost = 'BERU' | 'TLS';
export type TournamentMode = 'placement' | 'target-score';
export interface TournamentFormat {
  teamSize: number | null;
  games: number | null;
  mode: TournamentMode;
  targetScore: number | null;
}
/** Live-only standings row. Never filled for upcoming or finished events. */
export interface LeaderboardRow {
  position: number;
  team: string;
  score: number;
  games: number;
}
/** The Twitch archive of a past TLS/BERU event (matched by start time). Never teams, winners or standings. */
export interface TournamentVod {
  /** https://www.twitch.tv/videos/<digits> only. */
  url: string;
  /** https *.jtvnw.net only. */
  thumbnail: string | null;
  title: string;
  durationSec: number;
}
/** Product rule: no winner, players or finished standings anywhere in this shape. */
export interface Tournament {
  slug: string;
  name: string;
  /** Start time, ISO UTC. */
  date: string | null;
  host: TournamentHost | null;
  status: TournamentStatus;
  format: TournamentFormat;
  stream: string | null;
  url: string;
  leaderboard: LeaderboardRow[] | null;
  /** Finished TLS/BERU events only; absent or null otherwise. */
  vod?: TournamentVod | null;
}
export interface TournamentLists {
  upcoming: Tournament[];
  past: Tournament[];
}
export type TournamentsState = 'ok' | 'partial' | 'empty' | 'error';
export interface TournamentsResult extends TournamentLists {
  status: TournamentsState;
  updatedAt: string;
}
export interface LiveResponse {
  channels: ChannelStatus[];
  tournaments: TournamentLists;
  updatedAt: string;
  /** True when every upstream source failed; the API then caches briefly. */
  degraded?: boolean;
}

export const DEFAULT_CHANNEL = 'thelastsafe';

export const emptyLive = (): LiveResponse => ({
  channels: [],
  tournaments: { upcoming: [], past: [] },
  updatedAt: new Date().toISOString(),
});
