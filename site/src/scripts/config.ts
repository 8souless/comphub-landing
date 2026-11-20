// Settings you may edit. Everything the page's client scripts are configured with lives here.
import type { Lang } from '../i18n';
import type { FilmSources } from './film-media';

export type MapId = 'hajin' | 'rebirth' | 'zodiac';

export interface Poi {
  /** Path under public/, served from the site root. */
  img: string;
  /** Name per language; English is the fallback. */
  name: Record<Lang, string>;
}

export interface FilmSegment {
  /** Start time in the film, in seconds. */
  at: number;
  what: string;
}

export interface ScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SiteConfig {
  discord: string;
  channels: readonly string[];
  fallbackVod: string;
  film: FilmSources;
  maps: Record<MapId, readonly Poi[]>;
  liveApi: string;
  segments: readonly FilmSegment[];
  duration: number;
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
  // The scroll film in two encodes, both made by scripts/encode-film.mjs (run it again whenever the cut changes).
  // The small one goes to phones, Data Saver and slow connections (src/scripts/film-media.ts, chooseEncode).
  film: { desktop: '/media/film.mp4', mobile: '/media/film-mobile.mp4' },
  // Map bands over the film: point-of-interest images per map, with names in each language.
  // To replace an image, put the new file in public/media/maps/ and change its `img` here (16:9 for Hajin/Zodiac, square for Rebirth).
  maps: {
    hajin: [
      {
        img: '/media/maps/hajin-chang-san-air-base.webp',
        name: {
          en: 'Chang-San Air Base',
          it: 'Base aerea di Chang-San',
          fr: 'Base aérienne de Chang-San',
          es: 'Base aérea de Chang-San',
          de: 'Luftwaffenstützpunkt Chang-San',
        },
      },
      {
        img: '/media/maps/hajin-cheonwang-peak-array.webp',
        name: {
          en: 'Cheonwang Peak Array',
          it: 'Antenne del picco Cheonwang',
          fr: 'Antennes du pic Cheonwang',
          es: 'Antenas del pico Cheonwang',
          de: 'Antennenfeld am Cheonwang',
        },
      },
      {
        img: '/media/maps/hajin-mirae-general-hospital.webp',
        name: {
          en: 'Mirae General Hospital',
          it: 'Ospedale generale Mirae',
          fr: 'Hôpital général Mirae',
          es: 'Hospital general Mirae',
          de: 'Mirae-Krankenhaus',
        },
      },
      {
        img: '/media/maps/hajin-prison.webp',
        name: { en: 'Prison', it: 'Prigione', fr: 'Prison', es: 'Prisión', de: 'Gefängnis' },
      },
      {
        img: '/media/maps/hajin-songdo-wharf.webp',
        name: {
          en: 'Songdo Wharf',
          it: 'Molo di Songdo',
          fr: 'Quai de Songdo',
          es: 'Muelle de Songdo',
          de: 'Songdo-Kai',
        },
      },
      {
        img: '/media/maps/hajin-wolves-stadium.webp',
        name: {
          en: 'Wolves Stadium',
          it: 'Stadio Wolves',
          fr: 'Stade des Wolves',
          es: 'Estadio Wolves',
          de: 'Wolves-Stadion',
        },
      },
    ],
    rebirth: [
      {
        img: '/media/maps/rebirth-full.webp',
        name: {
          en: 'The whole island',
          it: 'L’isola intera',
          fr: 'L’île entière',
          es: 'La isla entera',
          de: 'Die ganze Insel',
        },
      },
      {
        img: '/media/maps/rebirth-prisonblock.webp',
        name: {
          en: 'Prison Block',
          it: 'Blocco carcerario',
          fr: 'Bloc pénitentiaire',
          es: 'Bloque penitenciario',
          de: 'Gefängnisblock',
        },
      },
      {
        img: '/media/maps/rebirth-chemeng.webp',
        name: {
          en: 'Chemical Engineering',
          it: 'Ingegneria chimica',
          fr: 'Génie chimique',
          es: 'Ingeniería química',
          de: 'Chemietechnik',
        },
      },
      {
        img: '/media/maps/rebirth-controlcenter.webp',
        name: {
          en: 'Control Center',
          it: 'Centro di controllo',
          fr: 'Centre de contrôle',
          es: 'Centro de control',
          de: 'Kontrollzentrum',
        },
      },
      {
        img: '/media/maps/rebirth-harbor.webp',
        name: { en: 'Harbor', it: 'Porto', fr: 'Port', es: 'Puerto', de: 'Hafen' },
      },
    ],
    zodiac: [
      {
        img: '/media/maps/zodiac-admin.webp',
        name: { en: 'Admin', it: 'Amministrazione', fr: 'Administration', es: 'Administración', de: 'Verwaltung' },
      },
      {
        img: '/media/maps/zodiac-cooling.webp',
        name: { en: 'Cooling', it: 'Raffreddamento', fr: 'Refroidissement', es: 'Refrigeración', de: 'Kühlanlage' },
      },
      {
        img: '/media/maps/zodiac-furnace.webp',
        name: { en: 'Furnace', it: 'Fornace', fr: 'Fourneau', es: 'Horno', de: 'Hochofen' },
      },
      {
        img: '/media/maps/zodiac-sentinel.webp',
        name: { en: 'Sentinel', it: 'Sentinel', fr: 'Sentinel', es: 'Sentinel', de: 'Sentinel' },
      },
      {
        img: '/media/maps/zodiac-solar.webp',
        name: { en: 'Solar Farm', it: 'Parco solare', fr: 'Ferme solaire', es: 'Planta solar', de: 'Solarpark' },
      },
      {
        img: '/media/maps/zodiac-trackline.webp',
        name: { en: 'Trackline', it: 'Trackline', fr: 'Trackline', es: 'Trackline', de: 'Trackline' },
      },
    ],
  },
  // Server route for live status, last broadcast and WZLabs tournaments (src/pages/api/live.ts, see DEPLOY.md).
  // JSON: { channels: [{ name, live, title, viewers, lastVod }], tournaments: { upcoming, past }, updatedAt }.
  // If the request fails (e.g. plain static preview), the page quietly keeps its neutral copy and example cards.
  liveApi: '/api/live',
  // Round-2 cut (48.97 s). Start time in the film (s) of each clean part; see .scratch/comphub-landing-round-2/research/film-cut.md
  segments: [
    { at: 0.0, what: 'doors' },
    { at: 0.57, what: 'rooftop' }, // S02 2.0s → S05 (hard joins)
    { at: 13.6, what: 'office' },
    { at: 18.27, what: 'hajin' }, // S06 2.6s → S08
    { at: 25.7, what: 'rebirth' }, // S08 island, S09 plant, S10 prison yard + platform
    { at: 32.8, what: 'zodiac' }, // S11 3.5s → S12
    { at: 39.33, what: 'desk' }, // S13 → S14 0–1.4s
    { at: 45.37, what: 'screen' }, // S14 3.7s → S15 2.3s (mascot steps in); the live player sits on this shot's screen
  ],
  duration: 48.95, // last usable time in the film (s)
  // Rect of the in-film screen that holds the Twitch player, in pixels of the 1280×720 film frame on the final shot.
  // When a new cut moves the screen, change only these four numbers; the player, poster and labels follow them.
  screen: { x: 150, y: 162, w: 500, h: 338 },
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
