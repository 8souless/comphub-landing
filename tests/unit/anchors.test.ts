import { describe, expect, it } from 'vitest';
import { isScrolled, pickActive } from '../../src/motion/anchors';

describe('anchors', () => {
  it('picks the section with the largest visible ratio, or null', () => {
    const ids = ['#what', '#desk'];
    expect(pickActive(new Map(), ids)).toBeNull();
    expect(
      pickActive(
        new Map([
          ['#what', 0.2],
          ['#desk', 0.7],
        ]),
        ids,
      ),
    ).toBe('#desk');
    expect(pickActive(new Map([['#other', 1]]), ids)).toBeNull();
  });

  it('flips is-scrolled once the hero is mostly gone', () => {
    expect(isScrolled(0, 900)).toBe(false);
    expect(isScrolled(540, 900)).toBe(false);
    expect(isScrolled(541, 900)).toBe(true);
  });
});
