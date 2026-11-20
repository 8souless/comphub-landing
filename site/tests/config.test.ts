import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/i18n';
import { CONFIG, DEFAULT_CHANNEL, LOGIN, isVodId, normalizeChannels } from '../src/scripts/config';
import { KP, layerAlpha, timeAt } from '../src/scripts/film-scrub';

const PUBLIC = join(import.meta.dirname, '..', 'public');
const publicFile = (p: string) => join(PUBLIC, ...p.split('/').filter(Boolean));

describe('CONFIG', () => {
  it('has an https Discord invite (or is empty for "coming soon")', () => {
    expect(CONFIG.discord === '' || /^https:\/\/discord\.(com|gg)\//.test(CONFIG.discord)).toBe(true);
  });

  it('lists valid Twitch logins, and a digits-only (or empty) fallback VOD', () => {
    expect(CONFIG.channels.length).toBeGreaterThan(0);
    for (const c of CONFIG.channels) expect(LOGIN.test(c), c).toBe(true);
    expect(CONFIG.fallbackVod === '' || isVodId(CONFIG.fallbackVod)).toBe(true);
  });

  it('points at files that exist in public/', () => {
    for (const src of Object.values(CONFIG.film)) expect(existsSync(publicFile(src)), src).toBe(true);
    for (const list of Object.values(CONFIG.maps))
      for (const poi of list) expect(existsSync(publicFile(poi.img)), poi.img).toBe(true);
  });

  it('names every map POI in all five languages', () => {
    for (const [map, list] of Object.entries(CONFIG.maps)) {
      expect(list.length, map).toBeGreaterThan(0);
      for (const poi of list) for (const l of LANGS) expect(poi.name[l]?.trim(), `${poi.img} ${l}`).toBeTruthy();
    }
  });

  it('has ascending film segments within the usable duration', () => {
    const times = CONFIG.segments.map((s) => s.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times[0]).toBe(0);
    expect(times[times.length - 1]).toBeLessThan(CONFIG.duration);
  });

  it('keeps the in-film screen rect inside the 1280×720 frame', () => {
    const { x, y, w, h } = CONFIG.screen;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + w).toBeLessThanOrEqual(1280);
    expect(y + h).toBeLessThanOrEqual(720);
  });
});

describe('normalizeChannels', () => {
  it('lowercases, filters and de-duplicates', () => {
    expect(normalizeChannels(['TheLastSafe', 'thelastsafe', 'no', 'bad name', 'ok_one'])).toEqual([
      'thelastsafe',
      'ok_one',
    ]);
  });
  it('falls back to the default channel', () => {
    expect(normalizeChannels([])).toEqual([DEFAULT_CHANNEL]);
  });
});

describe('scroll → film mapping', () => {
  it('has strictly increasing scroll keys and non-decreasing film times ending at the duration', () => {
    for (let i = 1; i < KP.length; i++) {
      expect(KP[i]![0]).toBeGreaterThan(KP[i - 1]![0]);
      expect(KP[i]![1]).toBeGreaterThanOrEqual(KP[i - 1]![1]);
    }
    expect(KP[KP.length - 1]![1]).toBe(CONFIG.duration);
  });

  it('interpolates between key points and clamps past the end', () => {
    expect(timeAt(0)).toBe(0);
    expect(timeAt(30)).toBeCloseTo(0.45);
    expect(timeAt(130)).toBe(3.6);
    expect(timeAt(10_000)).toBe(CONFIG.duration);
  });

  it('fades layers in and out', () => {
    expect(layerAlpha(0, 0, 35)).toBe(1);
    expect(layerAlpha(100, 75, 150)).toBe(1);
    expect(layerAlpha(74, 75, 150)).toBe(0);
    expect(layerAlpha(83, 75, 150)).toBeCloseTo(0.5);
  });
});
