// What the monitor shows and plays, decided from The Last Safe's live state. Pure, so it is tested without a DOM.
// Rule: nothing from Twitch loads as a player until the visitor presses Play; the picture on the monitor before that
// is a still (the live preview, the last broadcast's thumbnail, or the command-room still).
import type { DictKey } from '../i18n';

export type LiveState = 'live' | 'offline' | 'unknown';

/** State from /api/live (`live` true/false/null). */
export function liveStateOf(api: boolean | null | undefined): LiveState {
  return api === true ? 'live' : api === false ? 'offline' : 'unknown';
}

/** In-world command-room still used when there is nothing better to show. */
export const ROOM_POSTER = '/media/stills/command-room-960.webp';

const LOGIN = /^[a-z0-9_]{3,25}$/;
const HTTPS = /^https:\/\//;

/** The picture on the monitor: the live preview while live, else the last broadcast's thumbnail, else the room. */
export function screenPicture(state: LiveState, channel: string, vodThumb: string | null | undefined): string {
  if (state === 'live' && LOGIN.test(channel))
    return `https://static-cdn.jtvnw.net/previews-ttv/live_user_${channel}-1280x720.jpg`;
  return vodThumb && HTTPS.test(vodThumb) ? vodThumb : ROOM_POSTER;
}

const PLAYER = 'https://player.twitch.tv/';

/**
 * The Twitch embed Play loads: the live channel while live, else the last broadcast, else nothing. `parent` must be
 * the page's own host. Autoplay with sound is fine: the visitor just pressed Play.
 */
export function playerSrc(state: LiveState, channel: string, vodId: string | null, host: string): string | null {
  const parent = `&parent=${encodeURIComponent(host)}&autoplay=true`;
  if (state === 'live' && LOGIN.test(channel)) return `${PLAYER}?channel=${encodeURIComponent(channel)}${parent}`;
  if (vodId && /^\d+$/.test(vodId)) return `${PLAYER}?video=v${encodeURIComponent(vodId)}${parent}`;
  return null;
}

/** Below this projected width (CSS px) the player opens out of the monitor instead of playing on it. */
export const INSIDE_MIN_WIDTH = 560;

/** Whether the player plays on the monitor itself at this projected width. */
export const playsInside = (projectedWidth: number): boolean => projectedWidth >= INSIDE_MIN_WIDTH;

/** The section heading: "live" only when the channel is; never promises a broadcast there is none of. */
export function headingKey(state: LiveState, hasVod: boolean): DictKey {
  if (state === 'live') return 'liveTitle';
  return hasVod ? 'twTitle' : 'twTitleNone';
}
