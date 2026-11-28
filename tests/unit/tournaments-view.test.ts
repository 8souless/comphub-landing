import { describe, expect, it } from 'vitest';
import type { Tournament, TournamentsResult } from '../../src/lib/live-types';
import {
  EMPTY_TEXT,
  ERROR_TEXT,
  buildView,
  durationLabel,
  formatDuration,
  formatLocal,
  formatLocalDate,
  formatText,
  formatUtc,
  groupBySeries,
  loadingView,
  seriesOf,
  toPastRow,
  toRow,
} from '../../src/lib/tournaments-view';

const fmt = { teamSize: 3, games: 6, mode: 'placement' as const, targetScore: null };
const t = (o: Partial<Tournament> = {}): Tournament => ({
  slug: 's', name: 'Beru Cup', date: '2026-11-25T18:00:00.000Z', host: 'BERU', status: 'upcoming', format: fmt,
  stream: null, url: 'https://wzlabs.it/tournament/s', leaderboard: null, ...o,
});
const res = (o: Partial<TournamentsResult> = {}): TournamentsResult => ({
  status: 'ok', upcoming: [], past: [], updatedAt: 'x', ...o,
});

describe('formatting', () => {
  it('labels UTC explicitly and handles bad dates', () => {
    expect(formatUtc('2026-11-25T18:05:00Z')).toBe('25 Nov 2026, 18:05 UTC');
    expect(formatUtc(null)).toBe('Time to be announced');
    expect(formatUtc('nope')).toBe('Time to be announced');
  });
  it('renders local time in a given zone with a zone name', () => {
    expect(formatLocal('2026-11-25T18:00:00Z', 'en-GB', 'Europe/Rome')).toContain('19:00');
    expect(formatLocal(null)).toBe('Time to be announced');
  });
  it('describes the format', () => {
    expect(formatText(fmt)).toBe('Trios · 6 games');
    expect(formatText({ teamSize: 2, games: 15, mode: 'target-score', targetScore: 135 })).toBe('Duos · 15 games · first to 135');
    expect(formatText({ teamSize: 5, games: 1, mode: 'placement', targetScore: null })).toBe('5-player · 1 game');
    expect(formatText({ teamSize: null, games: null, mode: 'placement', targetScore: null })).toBe('Format to be announced');
  });
});

describe('buildView', () => {
  it('loading view is neutral', () => expect(loadingView()).toMatchObject({ state: 'loading', featured: null }));
  it('error for null or error results', () => {
    expect(buildView(null)).toMatchObject({ state: 'error', announce: ERROR_TEXT });
    expect(buildView(res({ status: 'error' })).state).toBe('error');
  });
  it('empty shows the designed message and still lists recent events without team info', () => {
    const v = buildView(res({ status: 'empty' }));
    expect(v).toMatchObject({ state: 'empty', featured: null, announce: EMPTY_TEXT });
    const withPast = buildView(res({ past: [t({ status: 'finished' })] }));
    expect(withPast.state).toBe('empty');
    expect(withPast.past).toHaveLength(1);
    expect(withPast.past[0]?.leaderboard).toEqual([]);
  });
  it('features the first event; live announces and keeps standings, upcoming never does', () => {
    const live = t({ status: 'live', leaderboard: [{ position: 1, team: 'A', score: 3, games: 1 }] });
    const v = buildView(res({ upcoming: [live, t({ slug: 'n' })] }));
    expect(v).toMatchObject({ state: 'ok', announce: 'Live now: Beru Cup' });
    expect(v.featured?.leaderboard).toHaveLength(1);
    expect(v.upcoming).toHaveLength(1);
    const up = buildView(res({ upcoming: [t({ leaderboard: [{ position: 1, team: 'A', score: 3, games: 1 }] })] }));
    expect(up.featured?.leaderboard).toEqual([]);
    expect(up.announce).toContain('Next event: Beru Cup');
  });
  it('partial keeps the data', () => expect(buildView(res({ status: 'partial', upcoming: [t()] })).state).toBe('partial'));
  it('falls back to a neutral host label', () => expect(toRow(t({ host: null })).hostLabel).toBe('WZLabs'));
});

describe('past rows with a Twitch archive', () => {
  const vod = { url: 'https://www.twitch.tv/videos/1', thumbnail: null, title: 'Day one', durationSec: 60 };
  it('a finished TLS/BERU row carries its vod (a copy) and stream, never standings', () => {
    const past = t({ status: 'finished', stream: 'thelastsafe', vod, leaderboard: [{ position: 1, team: 'A', score: 3, games: 1 }] });
    const row = toPastRow(past);
    expect(row).toMatchObject({ vod, stream: 'thelastsafe', leaderboard: [] });
    expect(row.vod).not.toBe(vod);
    expect(buildView(res({ past: [past] })).past[0]?.vod).toEqual(vod);
  });
  it('no vod found -> null; no host -> no vod or stream', () => {
    expect(toPastRow(t({ status: 'finished' }))).toMatchObject({ vod: null, stream: null });
    expect(toPastRow(t({ status: 'finished', host: null, vod, stream: 'x' }))).toMatchObject({ vod: null, stream: null });
  });
  it('upcoming and live rows never carry a vod', () => {
    expect(toRow(t({ vod }))).not.toHaveProperty('vod');
    expect(toPastRow(t({ status: 'live', vod }))).toMatchObject({ vod: null });
  });
});

describe('series', () => {
  it('derives the series from the title, then the host', () => {
    expect(seriesOf('La Privata dei Soldati #7', 'TLS')).toBe('La Privata dei Soldati');
    expect(seriesOf('TLS x BV Trios Cup', 'TLS')).toBe('TLS x BV');
    expect(seriesOf('TLS IG Night', 'TLS')).toBe('TLS IG');
    expect(seriesOf('BNC Open', 'BERU')).toBe('BNC');
    expect(seriesOf('Beru Scrims Duos', 'BERU')).toBe('Beru Scrims');
    expect(seriesOf('Friday Scrims', 'BERU')).toBe('Beru Scrims');
    expect(seriesOf('Big Night', 'TLS')).toBe('TLS');
    expect(seriesOf('Big Night', null)).toBe('WZLabs');
  });
  it('does not match words that only contain a series code', () => {
    expect(seriesOf('Bigger Cup', 'TLS')).toBe('TLS');
    expect(seriesOf('Obvious Cup', 'BERU')).toBe('BERU');
  });
  it('groups rows in the fixed series order, unknown series after, rows in schedule order', () => {
    const rows = [
      toRow(t({ slug: 'a', name: 'Beru Scrims A' })),
      toRow(t({ slug: 'b', name: 'Night Cup', host: 'TLS' })),
      toRow(t({ slug: 'c', name: 'La Privata dei Soldati #1', host: 'TLS' })),
      toRow(t({ slug: 'd', name: 'Beru Scrims B' })),
    ];
    const groups = groupBySeries(rows);
    expect(groups.map((g) => g.series)).toEqual(['La Privata dei Soldati', 'Beru Scrims', 'TLS']);
    expect(groups[1]?.rows.map((r) => r.slug)).toEqual(['a', 'd']);
    expect(groupBySeries([])).toEqual([]);
  });
  it('buildView groups every upcoming event and marks the featured series active', () => {
    const v = buildView(res({ upcoming: [t({ name: 'TLS x BV Cup', host: 'TLS' }), t({ slug: 'n', name: 'Beru Scrims' })] }));
    expect(v.activeSeries).toBe('TLS x BV');
    expect(v.groups.map((g) => g.series)).toEqual(['TLS x BV', 'Beru Scrims']);
    expect(v.groups[0]?.rows[0]).toBe(v.featured);
    expect(buildView(null)).toMatchObject({ groups: [], activeSeries: null });
    expect(loadingView()).toMatchObject({ groups: [], activeSeries: null });
  });
});

describe('past-card formatting', () => {
  it('formats a VOD length for display and for speech', () => {
    expect(formatDuration(13_330)).toBe('3:42:10');
    expect(formatDuration(2525)).toBe('42:05');
    expect(formatDuration(59)).toBe('0:59');
    expect(formatDuration(0)).toBe('');
    expect(formatDuration(Number.NaN)).toBe('');
    expect(durationLabel(13_330)).toBe('3 h 42 min');
    expect(durationLabel(20)).toBe('1 min');
    expect(durationLabel(-1)).toBe('');
  });
  it('shows a local calendar date only, with a fallback', () => {
    expect(formatLocalDate('2026-11-21T23:30:00Z', 'en-GB', 'Europe/Rome')).toBe('22 Nov 2026');
    expect(formatLocalDate(null)).toBe('Date not listed');
    expect(formatLocalDate('nope')).toBe('Date not listed');
  });
});
