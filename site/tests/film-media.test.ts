import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/scripts/config';
import { MOBILE_MAX_WIDTH, STILL_LEAD, chooseEncode, segmentAt, stillPath, stillTime } from '../src/scripts/film-media';
import { PRIME_AHEAD_VH, shouldPrime } from '../src/scripts/maps';

const PUBLIC = join(import.meta.dirname, '..', 'public');
const segs = [
  { at: 0, what: 'a' },
  { at: 2, what: 'b' },
  { at: 2.4, what: 'c' },
];

describe('chooseEncode', () => {
  it('sends wide screens on a good connection to the full encode', () => {
    expect(chooseEncode({ width: 1440, effectiveType: '4g' })).toBe('desktop');
    expect(chooseEncode({ width: MOBILE_MAX_WIDTH })).toBe('desktop');
  });

  it('sends narrow viewports to the small encode', () => {
    expect(chooseEncode({ width: 390, effectiveType: '4g' })).toBe('mobile');
    expect(chooseEncode({ width: MOBILE_MAX_WIDTH - 1 })).toBe('mobile');
  });

  it('respects Data Saver and slow connections on any width', () => {
    expect(chooseEncode({ width: 1920, saveData: true })).toBe('mobile');
    for (const t of ['slow-2g', '2g', '3g']) expect(chooseEncode({ width: 1920, effectiveType: t })).toBe('mobile');
  });
});

describe('segment → still', () => {
  it('finds the segment playing at a film time', () => {
    expect(segmentAt(0, segs)).toBe(0);
    expect(segmentAt(1.99, segs)).toBe(0);
    expect(segmentAt(2, segs)).toBe(1);
    expect(segmentAt(99, segs)).toBe(2);
    expect(segmentAt(-1, segs)).toBe(0);
  });

  it('takes each still a little after its segment starts, never past the next one', () => {
    expect(stillTime(0, segs, 10)).toBe(STILL_LEAD);
    expect(stillTime(1, segs, 10)).toBeCloseTo(2.2); // half-way to the next segment at 2.4
    expect(stillTime(2, segs, 10)).toBe(10); // the last one: the held final frame the live screen is measured on
    expect(() => stillTime(3, segs, 10)).toThrow(RangeError);
  });

  it('has a unique still on disk for every film segment', () => {
    const names = CONFIG.segments.map((s) => s.what);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(existsSync(join(PUBLIC, ...stillPath(n).split('/').filter(Boolean))), n).toBe(true);
  });
});

describe('map band image priming', () => {
  it('loads a band only once the scroll is near it', () => {
    expect(shouldPrime(0, 270)).toBe(false);
    expect(shouldPrime(270 - PRIME_AHEAD_VH - 1, 270)).toBe(false);
    expect(shouldPrime(270 - PRIME_AHEAD_VH, 270)).toBe(true);
    expect(shouldPrime(400, 270)).toBe(true);
  });
});
