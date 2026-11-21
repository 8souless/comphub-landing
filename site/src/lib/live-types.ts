// The /api/live JSON contract, shared by the server route and the client scripts.

export interface LastVod {
  id: string;
  title: string | null;
  date: string | null;
  /** Length in whole seconds, or null when Twitch gives none. */
  duration: number | null;
  /** 1280×720 https thumbnail on Twitch's CDN, or null (none yet, still processing, or unexpected host). */
  thumbnail: string | null;
}

export interface ChannelStatus {
  name: string;
  /** true = live, false = offline, null = unknown (no Twitch keys, or the channel was not found). */
  live: boolean | null;
  title: string | null;
  viewers: number | null;
  lastVod: LastVod | null;
}

export type TournamentStatus = 'upcoming' | 'live' | 'finished';

export interface TopTeam {
  place: number;
  team: string;
  score: number | null;
}

export interface Tournament {
  slug: string;
  name: string;
  date: string | null;
  host: string | null;
  status: TournamentStatus;
  winner: string | null;
  topTeams: TopTeam[];
  stream: string | null;
  url: string;
  /** The Last Safe's two circuits; events from any other circuit never reach the page. */
  circuit: Circuit;
  /** Players per team (3 = trios), or null when not given. */
  teamSize: number | null;
  /** Games played. */
  games: number | null;
  /** Teams in the standings. */
  teams: number | null;
  /** Match-point target when the format uses one, else null. */
  matchPoint: number | null;
}

export type Circuit = 'tls' | 'beru';

export interface Tournaments {
  upcoming: Tournament[];
  past: Tournament[];
}

export type NewsKind = 'patch' | 'news';

/** One official Warzone headline: shown as text, linking to the official article. */
export interface NewsItem {
  title: string;
  /** Publication day, YYYY-MM-DD. */
  date: string;
  kind: NewsKind;
  /** https://www.callofduty.com/blog/… or /patchnotes/… */
  url: string;
}

export interface LiveResponse {
  channels: ChannelStatus[];
  tournaments: Tournaments;
  /** Newest official Warzone headlines; [] when the source cannot be read (the page then uses its own list). */
  news: NewsItem[];
  updatedAt: string;
}
