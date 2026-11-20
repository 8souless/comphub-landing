import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChannelStatus } from '../src/lib/live-types';
import { fmtDuration, isoDuration } from '../src/scripts/format';
import { pickBroadcast, vodPlayerSrc } from '../src/scripts/last-broadcast';

const channel = (over: Partial<ChannelStatus> = {}): ChannelStatus => ({
  name: 'thelastsafe',
  live: false,
  title: null,
  viewers: null,
  lastVod: null,
  ...over,
});
const vod = { id: '111', title: 'Cup final', date: '2026-11-18T19:00:00Z', duration: 11560, thumbnail: null };

afterEach(() => vi.unstubAllGlobals());

describe('pickBroadcast', () => {
  it('uses the last VOD from /api/live first', () => {
    expect(pickBroadcast(channel({ lastVod: vod }), '999')).toEqual({ kind: 'vod', vod });
  });

  it('falls back to the manual fallbackVod as a replay with no invented facts', () => {
    expect(pickBroadcast(null, '2301234567')).toEqual({
      kind: 'replay',
      vod: { id: '2301234567', title: null, date: null, duration: null, thumbnail: null },
    });
    expect(pickBroadcast(channel({ lastVod: { ...vod, id: 'bad' } }), '42').kind).toBe('replay');
  });

  it('shows nothing when there is no data and no valid fallback', () => {
    expect(pickBroadcast(null, '')).toEqual({ kind: 'none', vod: null });
    expect(pickBroadcast(channel({ live: true }), 'v123')).toEqual({ kind: 'none', vod: null });
  });
});

describe('vodPlayerSrc', () => {
  it('builds the Twitch VOD embed with the page host as parent', () => {
    expect(vodPlayerSrc('111', 'comphub.example')).toBe(
      'https://player.twitch.tv/?video=v111&parent=comphub.example&autoplay=true',
    );
  });
});

describe('fmtDuration', () => {
  const inLang = (lang: string) => vi.stubGlobal('document', { documentElement: { lang } });

  it('formats hours and minutes in the page language', () => {
    inLang('en');
    expect(fmtDuration(11560)).toBe('3 hr 12 min');
    expect(fmtDuration(7200)).toBe('2 hr');
    expect(fmtDuration(30)).toBe('1 min');
    inLang('de');
    expect(fmtDuration(11560)).toBe('3 Std. 12 Min.');
  });

  it('returns an empty string when the length is unknown', () => {
    inLang('en');
    for (const v of [null, undefined, 0, -5, NaN]) expect(fmtDuration(v)).toBe('');
  });

  it('gives an ISO 8601 duration for <time datetime>', () => {
    expect(isoDuration(11560)).toBe('PT3H12M40S');
  });
});
