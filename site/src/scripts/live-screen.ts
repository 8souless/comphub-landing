// What the in-film screen shows, decided from the channel's live state. Pure, so it is tested without a DOM.
// Rule: the Twitch player is only mounted when the channel is known to be live, or after the visitor asks for it
// while the state is unknown. An offline channel never mounts Twitch (whose own offline card would end up in the film).
import type { DictKey } from '../i18n';

export type LiveState = 'live' | 'offline' | 'unknown';
/** player: Twitch iframe · poster: in-world still only · poster-load: still plus a "Load the Twitch player" button */
export type ScreenMode = 'player' | 'poster' | 'poster-load';

/** State from /api/live (`live` true/false/null) and, failing that, what the Twitch player itself reported. */
export function liveStateOf(api: boolean | null | undefined, seen?: boolean): LiveState {
  const v = typeof api === 'boolean' ? api : seen;
  return v === true ? 'live' : v === false ? 'offline' : 'unknown';
}

/** small: the screen is too small for Twitch's 400×300 minimum (phones). requested: the visitor clicked "Load". */
export function screenMode(state: LiveState, small: boolean, requested: boolean): ScreenMode {
  if (small || state === 'offline') return 'poster';
  if (state === 'live') return 'player';
  return requested ? 'player' : 'poster-load';
}

/** Heading over the screen: only claims "live" when the channel is. */
export function headingKey(state: LiveState): DictKey {
  return state === 'live' ? 'liveTitle' : state === 'offline' ? 'liveOffTitle' : 'liveUnknownTitle';
}

/** In-world command-room still used when no broadcast thumbnail is known. */
export const ROOM_POSTER = '/media/stills/command-room-960.webp';

/** Poster for the screen: the last broadcast's thumbnail when off air, else the command-room still. */
export function posterSrc(state: LiveState, lastVodThumb: string | null | undefined): string {
  return state !== 'live' && lastVodThumb && /^https:\/\//.test(lastVodThumb) ? lastVodThumb : ROOM_POSTER;
}
