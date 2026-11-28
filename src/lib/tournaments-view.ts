// Pure view-model for the tournaments section: strings only, no DOM. The browser script maps this to markup.
import { EMPTY_ANNOUNCE } from '../content/tournaments-copy';
import type { LeaderboardRow, Tournament, TournamentFormat, TournamentVod, TournamentsResult } from './live-types';

export type ViewState = 'loading' | 'ok' | 'partial' | 'empty' | 'error';

export interface RowView {
  slug: string;
  name: string;
  hostLabel: string;
  status: Tournament['status'];
  statusLabel: string;
  iso: string | null;
  /** SSR-safe text, always labelled UTC. The browser swaps in local time. */
  utcText: string;
  formatText: string;
  url: string;
  leaderboard: readonly LeaderboardRow[];
  /** Past TLS/BERU rows only: the matching Twitch archive, or null when none was found. */
  vod?: TournamentVod | null;
  /** Past TLS/BERU rows only: the Twitch login the event was streamed on. */
  stream?: string | null;
  /** Series name derived from the title and host ("La Privata dei Soldati", "TLS x BV", ..., else the host). */
  series: string;
}

/** Upcoming events of one series, in schedule order. */
export interface SeriesGroup {
  series: string;
  rows: RowView[];
}

export interface TournamentsView {
  state: ViewState;
  featured: RowView | null;
  upcoming: RowView[];
  past: RowView[];
  /** Every upcoming event (featured included), grouped by series in a fixed order. */
  groups: SeriesGroup[];
  /** The featured event's series: the one the UI marks as active. */
  activeSeries: string | null;
  /** Text for the aria-live region. */
  announce: string;
}

export const STATUS_LABEL: Readonly<Record<Tournament['status'], string>> = {
  upcoming: 'Upcoming',
  live: 'Live now',
  finished: 'Finished',
};
/** Full screen reader announcement when nothing is scheduled (the visible copy lives in tournaments-copy.ts). */
export const EMPTY_TEXT = EMPTY_ANNOUNCE;
export const ERROR_TEXT = 'Tournament data is unavailable right now. Try again in a minute.';
export const PARTIAL_TEXT = 'Some details could not be loaded.';
const TEAM_SIZE_LABEL: Readonly<Record<number, string>> = { 1: 'Solos', 2: 'Duos', 3: 'Trios', 4: 'Quads' };

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

export function formatUtc(iso: string | null): string {
  const ms = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(ms)) return 'Time to be announced';
  return `${new Intl.DateTimeFormat('en-GB', { ...DATE_OPTIONS, timeZone: 'UTC' }).format(ms)} UTC`;
}

/** Visitor-local time with a short zone name; locale defaults to the browser's. */
export function formatLocal(iso: string | null, locale?: string, timeZone?: string): string {
  const ms = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(ms)) return 'Time to be announced';
  return new Intl.DateTimeFormat(locale, { ...DATE_OPTIONS, timeZoneName: 'short', timeZone }).format(ms);
}

/** "Trios · 6 games" or "Duos · 15 games · first to 135". */
export function formatText(f: TournamentFormat): string {
  const parts: string[] = [];
  if (f.teamSize) parts.push(TEAM_SIZE_LABEL[f.teamSize] ?? `${f.teamSize}-player`);
  if (f.games) parts.push(`${f.games} ${f.games === 1 ? 'game' : 'games'}`);
  if (f.mode === 'target-score' && f.targetScore) parts.push(`first to ${f.targetScore}`);
  return parts.join(' · ') || 'Format to be announced';
}

/** Known series, most specific first. Matched against the event title; the host is the fallback. */
const SERIES_RULES: readonly { series: string; test: RegExp }[] = [
  { series: 'La Privata dei Soldati', test: /privata/i },
  { series: 'TLS x BV', test: /\bbv\b/i },
  { series: 'TLS IG', test: /\big\b/i },
  { series: 'BNC', test: /\bbnc\b/i },
  { series: 'Beru Scrims', test: /\bberu\b.*\bscrims?\b|\bscrims?\b.*\bberu\b/i },
];
export const SERIES_ORDER: readonly string[] = SERIES_RULES.map((r) => r.series);

export function seriesOf(name: string, host: Tournament['host']): string {
  const rule = SERIES_RULES.find((r) => r.test.test(name));
  if (rule) return rule.series;
  if (host === 'BERU' && /\bscrims?\b/i.test(name)) return 'Beru Scrims';
  return host ?? 'WZLabs';
}

/** Groups rows by series: known series in SERIES_ORDER, then the rest by first appearance. Rows keep their order. */
export function groupBySeries(rows: readonly RowView[]): SeriesGroup[] {
  const names = [...new Set(rows.map((r) => r.series))];
  const rank = (s: string): number => {
    const i = SERIES_ORDER.indexOf(s);
    return i === -1 ? SERIES_ORDER.length + names.indexOf(s) : i;
  };
  return names
    .sort((a, b) => rank(a) - rank(b))
    .map((series) => ({ series, rows: rows.filter((r) => r.series === series) }));
}

/** Visitor-local calendar date ("25 Nov 2026"), for past events. */
export function formatLocalDate(iso: string | null, locale?: string, timeZone?: string): string {
  const ms = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(ms)) return 'Date not listed';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(ms);
}

/** "3:42:10" or "42:05"; '' for a non-positive or non-finite length. */
export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Spoken duration for labels: "3 h 42 min" / "42 min". */
export function durationLabel(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${Math.max(m, 1)} min`;
}

export function toRow(t: Tournament): RowView {
  return {
    slug: t.slug,
    name: t.name,
    hostLabel: t.host ?? 'WZLabs',
    status: t.status,
    statusLabel: STATUS_LABEL[t.status],
    iso: t.date,
    utcText: formatUtc(t.date),
    formatText: formatText(t.format),
    url: t.url,
    // Standings only ever for a live event, whatever the payload says.
    leaderboard: t.status === 'live' ? (t.leaderboard ?? []) : [],
    series: seriesOf(t.name, t.host),
  };
}

/** Past row: name, date, format, plus the archive and stream of a finished TLS/BERU event. Never teams or standings. */
export function toPastRow(t: Tournament): RowView {
  const archived = t.status === 'finished' && t.host !== null;
  return {
    ...toRow(t),
    leaderboard: [],
    vod: archived && t.vod ? { ...t.vod } : null,
    stream: archived ? t.stream : null,
  };
}


const emptyView = (state: ViewState, announce: string): TournamentsView => ({
  state,
  featured: null,
  upcoming: [],
  past: [],
  groups: [],
  activeSeries: null,
  announce,
});

export const loadingView = (): TournamentsView => emptyView('loading', '');

export function announceText(featured: RowView | null, state: ViewState): string {
  if (state === 'error') return ERROR_TEXT;
  if (!featured) return EMPTY_TEXT;
  return featured.status === 'live' ? `Live now: ${featured.name}` : `Next event: ${featured.name}, ${featured.utcText}`;
}

/** Product rule: past rows carry name, date, format and their Twitch archive only, never teams or winners. */
export function buildView(result: TournamentsResult | null): TournamentsView {
  if (!result || result.status === 'error') {
    return emptyView('error', ERROR_TEXT);
  }
  const rows = result.upcoming.map(toRow);
  const [first, ...rest] = rows;
  const featured = first ?? null;
  const past = result.past.map(toPastRow);
  const state: ViewState = !featured ? 'empty' : result.status === 'partial' ? 'partial' : 'ok';
  return {
    state,
    featured,
    upcoming: rest,
    past,
    groups: groupBySeries(rows),
    activeSeries: featured?.series ?? null,
    announce: announceText(featured, state),
  };
}
