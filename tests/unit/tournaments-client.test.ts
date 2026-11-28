// A2: identical views render nothing; changed views render once.
import { describe, expect, it, vi } from 'vitest';
import { buildView, loadingView } from '../../src/lib/tournaments-view';
import { createApplier, viewSignature } from '../../src/scripts/tournaments-client';
import type { TournamentsResult } from '../../src/lib/live-types';

const result = (name: string): TournamentsResult => ({
  status: 'ok',
  updatedAt: 'u',
  past: [],
  upcoming: [
    {
      slug: 's', name, date: '2026-12-01T19:00:00.000Z', host: 'TLS', status: 'upcoming',
      format: { teamSize: 3, games: 6, mode: 'placement', targetScore: null }, stream: null,
      url: 'https://wzlabs.it/tournament/s', leaderboard: null,
    },
  ],
});

describe('tournaments refresh', () => {
  it('viewSignature is equal for equal data and differs when anything rendered changes', () => {
    expect(viewSignature(buildView(result('A')))).toBe(viewSignature(buildView(result('A'))));
    expect(viewSignature(buildView(result('A')))).not.toBe(viewSignature(buildView(result('B'))));
    expect(viewSignature(buildView(null))).not.toBe(viewSignature(loadingView()));
  });

  it('createApplier skips a refresh whose view is unchanged and paints a changed one', () => {
    const paint = vi.fn();
    const apply = createApplier(paint);
    expect(apply(loadingView())).toBe(true);
    expect(apply(buildView(result('A')))).toBe(true);
    expect(apply(buildView(result('A')))).toBe(false); // the minute refresh with the same data
    expect(apply(buildView(result('B')))).toBe(true);
    expect(apply(buildView(null))).toBe(true);
    expect(apply(buildView(null))).toBe(false);
    expect(paint).toHaveBeenCalledTimes(4);
  });
});
