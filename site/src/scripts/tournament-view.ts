// Pure helpers for the tournament board: circuit names, the filter, the format line and the counts.
// No DOM and no page state, so tests load this file directly.
import type { Dict } from '../i18n';
import type { Circuit, Tournament } from '../lib/live-types';

export type CircuitFilter = Circuit | 'all';

/** Circuit names are proper nouns: the same in every language. */
export const CIRCUIT_NAME: Readonly<Record<Circuit, string>> = { tls: 'TLS', beru: 'Beru Scrims' };

export const isCircuitFilter = (v: unknown): v is CircuitFilter => v === 'all' || v === 'tls' || v === 'beru';

const SIZE_KEY = { 1: 'fmtSolos', 2: 'fmtDuos', 3: 'fmtTrios', 4: 'fmtQuads' } as const;

/** Fills the {n} slot of a dictionary template. */
export const fill = (template: string, n: number): string => template.replace('{n}', String(n));

/** The format as short chips, e.g. ["Trios", "6 games", "16 teams"]; unknown parts are left out. */
export function formatChips(x: Pick<Tournament, 'teamSize' | 'games' | 'teams' | 'matchPoint'>, t: Dict): string[] {
  const size = x.teamSize != null && x.teamSize in SIZE_KEY ? t[SIZE_KEY[x.teamSize as keyof typeof SIZE_KEY]] : null;
  return [
    size,
    x.games != null ? fill(t.fmtGames, x.games) : null,
    x.teams != null ? fill(t.fmtTeams, x.teams) : null,
    x.matchPoint != null ? fill(t.fmtMp, x.matchPoint) : null,
  ].filter((v): v is string => !!v);
}

/** The events of one circuit, or all of them; order is kept. */
export function byCircuit<T extends Pick<Tournament, 'circuit'>>(list: readonly T[], filter: CircuitFilter): T[] {
  return filter === 'all' ? [...list] : list.filter((x) => x.circuit === filter);
}

/**
 * Second and third place under a winner. Usually places 2–3 of the standings; when the declared winner is not the
 * standings leader (a late correction), the winner is taken out instead, so no team shows twice or goes missing.
 */
export function runnersUp<T extends { team: string }>(top: readonly T[], winner: string | null | undefined): T[] {
  if (!winner || top[0]?.team === winner) return top.slice(1, 3);
  return top.filter((m) => m.team !== winner).slice(0, 2);
}

/** How many events each circuit has in a list. */
export function circuitCounts(list: readonly Pick<Tournament, 'circuit'>[]): Record<Circuit, number> {
  return list.reduce<Record<Circuit, number>>((acc, x) => ({ ...acc, [x.circuit]: acc[x.circuit] + 1 }), {
    tls: 0,
    beru: 0,
  });
}
