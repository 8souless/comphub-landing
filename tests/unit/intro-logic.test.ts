import { describe, expect, it } from 'vitest';
import {
  COPY_AT_SECONDS,
  INTRO_SEEN_KEY,
  LOAD_TIMEOUT_MS,
  canStartFilm,
  controlLabel,
  markSeen,
  pickSource,
  planIntro,
  readSeen,
  shouldRiseCopy,
} from '../../src/scripts/intro-logic';

describe('intro-logic', () => {
  it('plays only on a first, motion-ok visit', () => {
    expect(planIntro({ reducedMotion: false, seen: false })).toBe('play');
    expect(planIntro({ reducedMotion: true, seen: false })).toBe('skip');
    expect(planIntro({ reducedMotion: false, seen: true })).toBe('skip');
  });

  it('keeps the contract numbers', () => {
    expect(LOAD_TIMEOUT_MS).toBe(2500);
    expect(COPY_AT_SECONDS).toBeLessThan(4);
  });

  it('picks the mobile film on narrow screens, desktop otherwise or when mobile is missing', () => {
    const base = { desktop: 'd.mp4', mobileSrc: 'm.mp4' };
    expect(pickSource({ ...base, mobile: true })).toBe('m.mp4');
    expect(pickSource({ ...base, mobile: false })).toBe('d.mp4');
    expect(pickSource({ desktop: 'd.mp4', mobileSrc: '', mobile: true })).toBe('d.mp4');
  });

  it('round-trips the seen flag and survives throwing or missing storage', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    expect(readSeen(storage)).toBe(false);
    markSeen(storage);
    expect(store.get(INTRO_SEEN_KEY)).toBe('1');
    expect(readSeen(storage)).toBe(true);
    const broken = {
      getItem: (): string | null => {
        throw new Error('blocked');
      },
      setItem: (): void => {
        throw new Error('blocked');
      },
    };
    expect(readSeen(broken)).toBe(false);
    expect(() => markSeen(broken)).not.toThrow();
    expect(readSeen(null)).toBe(false);
    expect(() => markSeen(null)).not.toThrow();
  });

  it('knows when the film can start, when the copy rises and what the control says', () => {
    expect(canStartFilm(2)).toBe(false);
    expect(canStartFilm(3)).toBe(true);
    expect(shouldRiseCopy(COPY_AT_SECONDS - 0.01)).toBe(false);
    expect(shouldRiseCopy(COPY_AT_SECONDS)).toBe(true);
    expect(controlLabel(false)).toBe('Skip intro');
    expect(controlLabel(true)).toBe('Replay intro');
  });
});
