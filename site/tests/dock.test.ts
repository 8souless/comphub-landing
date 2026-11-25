import { describe, expect, it } from 'vitest';
import { DOCK_AT, dockShown } from '../src/scripts/dock';

describe('dockShown', () => {
  it('keeps the island hidden while most of the hero is in view', () => {
    expect(dockShown(1)).toBe(false);
    expect(dockShown(DOCK_AT)).toBe(false);
  });

  it('shows the island once most of the hero has scrolled away', () => {
    expect(dockShown(DOCK_AT - 0.01)).toBe(true);
    expect(dockShown(0)).toBe(true);
  });
});
