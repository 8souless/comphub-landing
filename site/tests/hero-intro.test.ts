import { describe, expect, it } from 'vitest';
import { REST_RATE, SPLIT, restRate, splitOpacity, splitProgress, startMode } from '../src/scripts/hero-intro';

describe('splitProgress', () => {
  it('stays closed until the doors start to part', () => {
    expect(splitProgress(0)).toBe(0);
    expect(splitProgress(SPLIT.from)).toBe(0);
  });

  it('opens fully once the doors are apart, and stays open', () => {
    expect(splitProgress(SPLIT.to)).toBe(1);
    expect(splitProgress(99)).toBe(1);
  });

  it('is half open half-way through the door opening', () => {
    expect(splitProgress((SPLIT.from + SPLIT.to) / 2)).toBeCloseTo(0.5);
  });
});

describe('splitOpacity', () => {
  it('is solid while the halves are close and gone once they are apart', () => {
    expect(splitOpacity(0)).toBe(1);
    expect(splitOpacity(0.7)).toBe(1);
    expect(splitOpacity(1)).toBe(0);
  });
});

describe('restRate', () => {
  const end = 4;

  it('plays at normal speed until the last stretch', () => {
    expect(restRate(0, end)).toBe(1);
    expect(restRate(end - 1, end)).toBe(1);
  });

  it('slows to the floor rate on the last frame, never stopping', () => {
    expect(restRate(end, end)).toBeCloseTo(REST_RATE.min);
    expect(restRate(end + 1, end)).toBeCloseTo(REST_RATE.min);
  });

  it('only ever slows down as the clip nears its end', () => {
    let last = 1;
    for (let t = end - REST_RATE.span; t <= end; t += 0.05) {
      const r = restRate(t, end);
      expect(r).toBeLessThanOrEqual(last + 1e-9);
      last = r;
    }
  });
});

describe('startMode', () => {
  it('plays the doors by default', () => {
    expect(startMode({ saveData: false, scrolled: false })).toBe('play');
  });

  it('goes straight to the resting frame under Data Saver, or when the page opens scrolled down', () => {
    expect(startMode({ saveData: true, scrolled: false })).toBe('rest');
    expect(startMode({ saveData: false, scrolled: true })).toBe('rest');
  });
});
