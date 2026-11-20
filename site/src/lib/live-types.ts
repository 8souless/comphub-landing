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

export interface Prize {
  prizePool: number;
  currency: string;
  split: { place: number; amount: number }[];
  freeEntry: true;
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
  prize?: Prize;
}

export interface Tournaments {
  upcoming: Tournament[];
  past: Tournament[];
}

export interface LiveResponse {
  channels: ChannelStatus[];
  tournaments: Tournaments;
  updatedAt: string;
}
