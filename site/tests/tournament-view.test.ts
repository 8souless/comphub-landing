import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en';
import { it as itDict } from '../src/i18n/it';
import {
  CIRCUIT_NAME,
  byCircuit,
  circuitCounts,
  fill,
  formatChips,
  isCircuitFilter,
  runnersUp,
} from '../src/scripts/tournament-view';

const fmt = { teamSize: 3, games: 6, teams: 16, matchPoint: null };

describe('formatChips', () => {
  it('reads team size, games and teams in the page language', () => {
    expect(formatChips(fmt, en)).toEqual(['Trios', '6 games', '16 teams']);
    expect(formatChips(fmt, itDict)).toEqual(['Trio', '6 partite', '16 squadre']);
  });

  it('adds the match point when the format has one', () => {
    expect(formatChips({ ...fmt, matchPoint: 135 }, en)).toContain('Match point 135');
  });

  it('leaves out what is unknown', () => {
    expect(formatChips({ teamSize: 7, games: null, teams: null, matchPoint: null }, en)).toEqual([]);
  });
});

describe('byCircuit', () => {
  const list = [
    { circuit: 'tls' as const, slug: 'a' },
    { circuit: 'beru' as const, slug: 'b' },
    { circuit: 'tls' as const, slug: 'c' },
  ];

  it('keeps one circuit, in order', () => {
    expect(byCircuit(list, 'tls').map((x) => x.slug)).toEqual(['a', 'c']);
    expect(byCircuit(list, 'beru').map((x) => x.slug)).toEqual(['b']);
  });

  it('returns a copy of everything for "all"', () => {
    const all = byCircuit(list, 'all');
    expect(all).toEqual(list);
    expect(all).not.toBe(list);
  });

  it('counts each circuit', () => {
    expect(circuitCounts(list)).toEqual({ tls: 2, beru: 1 });
    expect(circuitCounts([])).toEqual({ tls: 0, beru: 0 });
  });
});

describe('runnersUp', () => {
  const top = [{ team: 'A' }, { team: 'B' }, { team: 'C' }];

  it('takes places two and three under the standings leader', () => {
    expect(runnersUp(top, 'A').map((m) => m.team)).toEqual(['B', 'C']);
    expect(runnersUp(top, null).map((m) => m.team)).toEqual(['B', 'C']);
  });

  it('never repeats a declared winner who is not the standings leader', () => {
    expect(runnersUp(top, 'B').map((m) => m.team)).toEqual(['A', 'C']);
    expect(runnersUp(top, 'Z').map((m) => m.team)).toEqual(['A', 'B']);
  });
});

describe('names and filters', () => {
  it('names the two circuits the same in every language', () => {
    expect(CIRCUIT_NAME).toEqual({ tls: 'TLS', beru: 'Beru Scrims' });
  });

  it('accepts only the three filter values', () => {
    expect(['all', 'tls', 'beru'].every(isCircuitFilter)).toBe(true);
    expect(isCircuitFilter('ewc')).toBe(false);
  });

  it('fills the count slot', () => {
    expect(fill('{n} events', 22)).toBe('22 events');
  });
});
