import { describe, expect, it } from 'vitest';
import { WORD_REST, splitWords, wordOpacity } from '../../../src/motion/motion-fx';

describe('word reveal', () => {
  it('lights words up in order with the scroll progress', () => {
    expect(wordOpacity(0, 4, 0)).toBe(WORD_REST);
    expect(wordOpacity(0, 4, 0.25)).toBe(1);
    expect(wordOpacity(1, 4, 0.25)).toBe(WORD_REST);
    expect(wordOpacity(1, 4, 0.375)).toBeCloseTo(WORD_REST + (1 - WORD_REST) * 0.5, 10);
    expect(wordOpacity(3, 4, 1)).toBe(1);
    expect(wordOpacity(2, 0, 0)).toBe(1);
  });

  it('never leaves the 0..1 range for out-of-range progress', () => {
    for (const p of [-1, 0, 0.5, 1, 2]) {
      const o = wordOpacity(2, 5, p);
      expect(o).toBeGreaterThanOrEqual(WORD_REST);
      expect(o).toBeLessThanOrEqual(1);
    }
  });

  it('splits on any whitespace and drops empties', () => {
    expect(splitWords('  The Last  Safe\nhosts ')).toEqual(['The', 'Last', 'Safe', 'hosts']);
    expect(splitWords('')).toEqual([]);
  });
});
