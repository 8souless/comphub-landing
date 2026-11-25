import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONFIG, DEFAULT_CHANNEL, LOGIN, isVodId, normalizeChannels } from '../src/scripts/config';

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

  it('points the hero at files that exist in public/', () => {
    const { video, hold, matte } = CONFIG.intro;
    for (const src of [video.desktop, video.mobile, hold, matte]) expect(existsSync(publicFile(src)), src).toBe(true);
  });

  it('keeps the hero lockup and the Operator cut-out inside the 1280×720 frame', () => {
    const { lockup, matteBox: m, end } = CONFIG.intro;
    expect(lockup.x).toBeGreaterThanOrEqual(0);
    expect(lockup.y).toBeGreaterThanOrEqual(0);
    expect(lockup.x + lockup.w).toBeLessThanOrEqual(1280);
    expect(m.x).toBeGreaterThanOrEqual(0);
    expect(m.y).toBeGreaterThanOrEqual(0);
    expect(m.x + m.w).toBeLessThanOrEqual(1280);
    expect(m.y + m.h).toBeLessThanOrEqual(720);
    expect(end).toBeGreaterThan(0);
  });

  it('points the monitor scene at a plate that exists, with its focus inside the frame', () => {
    const { plate, focus } = CONFIG.monitor;
    expect(existsSync(publicFile(plate)), plate).toBe(true);
    expect(focus.x).toBeGreaterThan(0);
    expect(focus.x).toBeLessThan(1280);
    expect(focus.y).toBeGreaterThan(0);
    expect(focus.y).toBeLessThan(720);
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
