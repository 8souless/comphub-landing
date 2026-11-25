import { describe, expect, it } from 'vitest';
import { I18N } from '../src/i18n';
import {
  INSIDE_MIN_WIDTH,
  ROOM_POSTER,
  headingKey,
  liveStateOf,
  playerSrc,
  playsInside,
  screenPicture,
} from '../src/scripts/live-screen';

describe('liveStateOf', () => {
  it('reads /api/live, and says unknown when it cannot tell', () => {
    expect(liveStateOf(true)).toBe('live');
    expect(liveStateOf(false)).toBe('offline');
    expect(liveStateOf(null)).toBe('unknown');
    expect(liveStateOf(undefined)).toBe('unknown');
  });
});

describe('screenPicture', () => {
  const thumb = 'https://static-cdn.jtvnw.net/cf_vods/x/thumb/thumb0-1280x720.jpg';

  it('shows the live preview while the channel is live', () => {
    expect(screenPicture('live', 'thelastsafe', thumb)).toBe(
      'https://static-cdn.jtvnw.net/previews-ttv/live_user_thelastsafe-1280x720.jpg',
    );
  });

  it('shows the last broadcast off air, else the command room', () => {
    expect(screenPicture('offline', 'thelastsafe', thumb)).toBe(thumb);
    expect(screenPicture('unknown', 'thelastsafe', null)).toBe(ROOM_POSTER);
    expect(screenPicture('offline', 'thelastsafe', 'http://insecure.example/x.jpg')).toBe(ROOM_POSTER);
  });
});

describe('playerSrc', () => {
  it('plays the live channel while live, with the page host as parent', () => {
    expect(playerSrc('live', 'thelastsafe', '123', 'comphub.example')).toBe(
      'https://player.twitch.tv/?channel=thelastsafe&parent=comphub.example&autoplay=true',
    );
  });

  it('plays the last broadcast otherwise, and nothing without one', () => {
    expect(playerSrc('offline', 'thelastsafe', '2301234567', 'localhost')).toBe(
      'https://player.twitch.tv/?video=v2301234567&parent=localhost&autoplay=true',
    );
    expect(playerSrc('unknown', 'thelastsafe', null, 'localhost')).toBeNull();
    expect(playerSrc('offline', 'thelastsafe', 'abc', 'localhost')).toBeNull();
  });
});

describe('playsInside', () => {
  it('plays on the monitor only when it is big enough on screen', () => {
    expect(playsInside(INSIDE_MIN_WIDTH)).toBe(true);
    expect(playsInside(INSIDE_MIN_WIDTH - 1)).toBe(false);
  });
});

describe('headingKey', () => {
  it('only says "live" when the channel is, and never promises a missing broadcast', () => {
    expect(I18N.en[headingKey('live', false)]).toBe('Live on Twitch');
    expect(headingKey('offline', true)).toBe('twTitle');
    expect(headingKey('unknown', false)).toBe('twTitleNone');
  });
});
