import { describe, expect, it } from 'vitest';
import { I18N } from '../src/i18n';
import { ROOM_POSTER, headingKey, liveStateOf, posterSrc, screenMode } from '../src/scripts/live-screen';

describe('liveStateOf', () => {
  it('trusts /api/live first, then what the player reported', () => {
    expect(liveStateOf(true)).toBe('live');
    expect(liveStateOf(false, true)).toBe('offline');
    expect(liveStateOf(null, true)).toBe('live');
    expect(liveStateOf(undefined, false)).toBe('offline');
    expect(liveStateOf(null)).toBe('unknown');
  });
});

describe('screenMode', () => {
  it('mounts Twitch only when live, or on request while unknown', () => {
    expect(screenMode('live', false, false)).toBe('player');
    expect(screenMode('unknown', false, false)).toBe('poster-load');
    expect(screenMode('unknown', false, true)).toBe('player');
  });

  it('never mounts Twitch for an offline channel, even on request', () => {
    expect(screenMode('offline', false, false)).toBe('poster');
    expect(screenMode('offline', false, true)).toBe('poster');
  });

  it('shows only the poster on phones', () => {
    for (const s of ['live', 'offline', 'unknown'] as const) expect(screenMode(s, true, true)).toBe('poster');
  });
});

describe('heading and poster', () => {
  it('only says "live" when the channel is', () => {
    expect(I18N.en[headingKey('live')]).toBe('Live on Twitch');
    expect(I18N.en[headingKey('offline')]).toMatch(/^Off air/);
    expect(I18N.en[headingKey('unknown')]).not.toMatch(/^Live/);
  });

  it('uses the last broadcast thumbnail off air, else the command-room still', () => {
    const thumb = 'https://static-cdn.jtvnw.net/cf_vods/x/thumb/thumb0-1280x720.jpg';
    expect(posterSrc('offline', thumb)).toBe(thumb);
    expect(posterSrc('offline', null)).toBe(ROOM_POSTER);
    expect(posterSrc('live', thumb)).toBe(ROOM_POSTER);
    expect(posterSrc('unknown', 'http://insecure.example/x.jpg')).toBe(ROOM_POSTER);
  });
});
