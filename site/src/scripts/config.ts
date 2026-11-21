// Settings you may edit. Everything the page's client scripts are configured with lives here.
import type { FilmSources } from './film-media';

export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The self-opening hero: the door clip, the frame it rests on, and where the lockup and Operator cut-out sit on it. */
export interface HeroIntro {
  /** The clip in two encodes, made by scripts/encode-film.mjs. */
  video: FilmSources;
  /** The clip's last frame (1280×720): the rest state, and all that reduced motion shows. */
  hold: string;
  /** The Operator's head and shoulders cut from the hold frame (scripts/cut-hero-matte.py), laid over the lockup. */
  matte: string;
  /** Where the cut-out sits, in pixels of the 1280×720 frame (printed by cut-hero-matte.py). */
  matteBox: ScreenRect;
  /** Where the lockup sits on the frame: left, top and width in frame pixels; its height follows its aspect ratio. */
  lockup: { x: number; y: number; w: number };
  /** Clip length in seconds: the master cut is used from 0 to here. */
  end: number;
}

export interface SiteConfig {
  discord: string;
  channels: readonly string[];
  fallbackVod: string;
  intro: HeroIntro;
  liveApi: string;
  screen: ScreenRect;
}

/** Twitch login names: 3–25 lowercase letters, digits or underscores. */
export const LOGIN = /^[a-z0-9_]{3,25}$/;
export const DEFAULT_CHANNEL = 'thelastsafe';

export const CONFIG: SiteConfig = {
  discord: 'https://discord.com/invite/PmqbyY7yVA', // The Last Safe's Discord invite. Empty = button shows "coming soon".
  // Twitch logins shown in the channel switcher; the first one is the default.
  // WZLabs' own Twitch channel name is still unconfirmed: add it here (and to TWITCH_CHANNELS on Vercel) once known.
  // Channels listed in TWITCH_CHANNELS are added to the switcher automatically too.
  channels: ['thelastsafe'],
  // Manual fallback: a Twitch VOD id (digits only, e.g. '2301234567') to play on the default channel when it is offline
  // and /api/live has no Twitch keys. Empty = Twitch's own offline screen. With keys, the last broadcast is found automatically.
  fallbackVod: '',
  // The hero: the doors open by themselves on load and the clip rests on its last frame (film-v2, 0 → 4 s).
  // Change `end`, then run scripts/encode-film.mjs and scripts/cut-hero-matte.py again, and copy the box it prints.
  intro: {
    video: { desktop: '/media/hero/intro.mp4', mobile: '/media/hero/intro-mobile.mp4' },
    hold: '/media/hero/hold.webp',
    matte: '/media/hero/operator-matte.webp',
    matteBox: { x: 536, y: 120, w: 240, h: 210 },
    // Centred on the Operator's helmet, baseline just under its crown, so the helmet overlaps the letters.
    lockup: { x: 281, y: 54, w: 740 },
    end: 4.0,
  },
  // Server route for live status, last broadcast and WZLabs tournaments (src/pages/api/live.ts, see DEPLOY.md).
  // JSON: { channels: [{ name, live, title, viewers, lastVod }], tournaments: { upcoming, past }, updatedAt }.
  // If the request fails (e.g. plain static preview), the page quietly keeps its neutral copy and example cards.
  liveApi: '/api/live',
  // Parked until milestone 3 (the last broadcast inside the monitor): rect of the in-film screen on the desk shot,
  // in pixels of the 1280×720 film frame.
  // Largest rectangle inside the curved monitor's screen (corners TL 128,165 · TR 716,204 · BR 716,466 · BL 128,486).
  // When a new cut moves the screen, change only these four numbers; the player, poster and labels follow them.
  screen: { x: 128, y: 204, w: 588, h: 262 },
};

/** Lowercased, valid, de-duplicated channel logins; falls back to the default channel. */
export function normalizeChannels(list: readonly unknown[]): string[] {
  const out = [...new Set(list.map((c) => String(c).toLowerCase()).filter((c) => LOGIN.test(c)))];
  return out.length ? out : [DEFAULT_CHANNEL];
}

/** True for a Twitch VOD id (digits only). */
export const isVodId = (v: unknown): v is string => typeof v === 'string' && /^\d+$/.test(v);

/** Channel list used at runtime (mutable: channels from TWITCH_CHANNELS join it once /api/live answers). */
export const channels: string[] = normalizeChannels(CONFIG.channels);
export const mainChannel = channels[0] ?? DEFAULT_CHANNEL;
export const twitchUrl = (login: string): string => `https://www.twitch.tv/${login}`;
export const vodUrl = (id: string): string => `https://www.twitch.tv/videos/${id}`;
export const TWITCH = twitchUrl(mainChannel);
export const VIDEOS = `${TWITCH}/videos`;
