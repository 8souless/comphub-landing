// Maps section copy and media. Every fact, tag and player view comes from docs/research/maps.md (researched
// 28 Nov 2026, sources linked per line); nothing here is invented. Where the research found no pro opinion the map
// says so (`voicesNote`) instead of borrowing one. Images: tools/art/maps_build.py writes
// public/media/maps/<media>/<slug>-<width>.webp from the user's own files.

export interface MapSource {
  label: string;
  href: string;
}

/** A player, creator or press view. `quote` = the words are verbatim (rendered in quotation marks), else a summary. */
export interface MapVoice {
  who: string;
  role: string;
  text: string;
  quote: boolean;
  source: MapSource;
}

export interface MapPoi {
  name: string;
  slug: string;
  /** Short sourced note; omitted when the research has nothing specific. */
  note?: string;
  alt: string;
}

/** `ground`: ground-level screenshots (16:9). `tactical`: top-down map crops with the POI zone highlighted (1:1). */
export type MapView = 'ground' | 'tactical';

export interface MapItem {
  id: string;
  media: 'hajin' | 'zodiac' | 'rebirth';
  view: MapView;
  name: string;
  mode: string;
  origin: string;
  /** Availability note, e.g. a map that is not in the current rotation. */
  status?: string;
  intro: string;
  tags: [string, string, string];
  hero: { slug: string; alt: string };
  pois: MapPoi[];
  poisNote: string;
  voices: MapVoice[];
  voicesNote?: string;
}

export interface MapsContent {
  kicker: string;
  title: string;
  lead: string;
  labels: {
    tabs: string;
    plays: string;
    voices: string;
    pois: string;
    prev: string;
    next: string;
    newTab: string;
  };
  items: MapItem[];
}

/** Pixel widths written per view by tools/art/maps_build.py (the hero of a ground map also has a 1920). */
export const MAP_WIDTHS: Record<MapView, { poi: number[]; hero: number[]; ratio: [number, number] }> = {
  ground: { poi: [640, 1280], hero: [640, 1280, 1920], ratio: [16, 9] },
  tactical: { poi: [640, 1080], hero: [640, 1080], ratio: [1, 1] },
};

export const mapImage = (media: MapItem['media'], slug: string, width: number): string =>
  `/media/maps/${media}/${slug}-${width}.webp`;

export const mapSrcset = (media: MapItem['media'], slug: string, widths: number[]): string =>
  widths.map((w) => `${mapImage(media, slug, w)} ${w}w`).join(', ');

const TIMESAVER_S1 = 'https://timesaver.gg/blog/modern-warfare-4-warzone-zodiac-map-season-1';

export const MAPS: MapsContent = {
  kicker: 'Maps',
  title: 'Hajin, Zodiac and Rebirth Island',
  lead: 'Hajin and Zodiac replaced Verdansk and Rebirth Island when Warzone Season 1 went live on 6 November 2026. Rebirth Island is due back later in Season 1.',
  labels: {
    tabs: 'Maps',
    plays: 'How it plays',
    voices: 'What players say',
    pois: 'Points of interest',
    prev: 'Scroll points of interest back',
    next: 'Scroll points of interest forward',
    newTab: '(opens in a new tab)',
  },
  items: [
    {
      id: 'hajin',
      media: 'hajin',
      view: 'ground',
      name: 'Hajin',
      mode: 'Battle royale',
      origin: 'Modern Warfare 4 · DMZ from 23 Oct 2026, Warzone from 6 Nov 2026',
      intro:
        'A large map set in a Korean exclusion zone after the Modern Warfare 4 campaign: rural military land in the west, a dense modern city in the east. Open farmland gives long sightlines while the urban core plays tighter. Its size makes early rotations and vehicles important, and the weather changes from match to match.',
      tags: ['Long sightlines', 'Vehicle rotations', 'Dense city core'],
      hero: { slug: 'prison', alt: 'The walled 14th Political Prison on Hajin from above, forest and mountains behind' },
      pois: [
        { name: '14th Political Prison', slug: 'prison', note: 'Walled complex with the Citadel at its centre', alt: 'Aerial view of the 14th Political Prison: a walled compound with watch posts, forest around it' },
        { name: 'Citadel', slug: 'citadel', note: 'Y-shaped fortress inside the 14th Political Prison', alt: 'Courtyard of grey state buildings in the Citadel, a military jeep and fuel drums in front' },
        { name: 'Songdo Wharf', slug: 'songdo-wharf', note: 'East side: beach, pier, lighthouse, market and train station', alt: 'Songdo Wharf from above: a roundabout, low-rise blocks and an apartment tower by the coast' },
        { name: 'Imjin Farmland', slug: 'imjin-farmland', note: 'Open fields, exposed to long-range fire', alt: 'Imjin Farmland: open fields with storage tanks and farm buildings, mountains in the distance' },
        { name: 'Hajin River Heights', slug: 'river-heights', alt: 'A street corner in Hajin River Heights with shopfronts, Korean signage and a car park entrance' },
        { name: 'Wolves Stadium', slug: 'wolves-stadium', alt: 'The entrance of Wolves Stadium with team banners above wide steps' },
        { name: 'Cheonwang Peak Array', slug: 'cheonwang-peak', alt: 'Antenna masts on the forested Cheonwang peak with the city skyline behind' },
      ],
      poisNote: '7 of 13 major points of interest, NuriGO Mall among those not shown. Names come from DMZ coverage',
      voices: [
        {
          who: 'ModernWarzone',
          role: 'Fan news account on X',
          text: 'One of the best big Warzone sized maps',
          quote: true,
          source: { label: 'X post', href: 'https://x.com/ModernWarzone/status/2113370646088757414' },
        },
        {
          who: 'r/CODWarzone',
          role: 'Players, launch week',
          text: 'Threads complained about poor visibility, mostly on Hajin',
          quote: false,
          source: { label: 'Timesaver', href: TIMESAVER_S1 },
        },
        {
          who: 'Sportskeeda',
          role: 'DMZ review',
          text: 'Praises how much there is to do, and says the size makes vehicles close to required',
          quote: false,
          source: { label: 'Sportskeeda', href: 'https://www.sportskeeda.com/call-of-duty-game/modern-warfare-4-dmz-review' },
        },
      ],
      voicesNote: 'No pro or caster views on Hajin yet, as of 28 Nov 2026',
    },
    {
      id: 'zodiac',
      media: 'zodiac',
      view: 'ground',
      name: 'Zodiac',
      mode: 'Resurgence',
      origin: 'Modern Warfare 4 · Beenox with Infinity Ward · Warzone from 6 Nov 2026',
      intro:
        'A compact map built around the DRC Advanced Systems drone headquarters on the South Korean coast. Fights are close to mid range, with rooftop high ground at Admin and tunnels, sewers and mines for flanking. Trains on a double railway move through the map and act as cover.',
      tags: ['Underground flanks', 'Rooftop high ground', 'Moving cover'],
      hero: { slug: 'admin', alt: 'The Admin tower on Zodiac above the railway, wind turbines and a snowy mountain behind' },
      pois: [
        { name: 'Admin', slug: 'admin', note: 'Central tower with 360-degree rooftop views and ziplines', alt: 'Admin: a control tower beside the railway bridge, wind turbines on the ridge' },
        { name: 'Trackline', slug: 'trackline', note: 'The double railway where the trains run', alt: 'A glass office block at Trackline with yellow autumn trees in front' },
        { name: 'Furnace', slug: 'furnace', note: 'Heavy manufacturing, conveyor belts and fuel barrels', alt: 'Furnace: a white and teal factory hall with a truck parked outside' },
        { name: 'Old Mines', slug: 'old-mines', note: 'Low-light area that links to tunnel flanks', alt: 'Old Mines: weathered wooden mine buildings over rail tracks among pine trees' },
        { name: 'Solar', slug: 'solar', note: 'Moving solar panels with angled sightlines', alt: 'Solar: rows of solar panels on a dirt yard, wind turbines behind' },
        { name: 'Depot', slug: 'depot', note: 'Compact industrial yard with short engagements', alt: 'Depot: a concrete yard wall and green hangar huts under factory chimneys' },
        { name: 'R&D', slug: 'r-and-d', note: 'Research facilities', alt: 'R&D: a round research building beside rail lines, wind turbines on the ridge' },
      ],
      poisNote: '7 of 10 points of interest',
      voices: [
        {
          who: 'mw4.gg',
          role: 'Beta reactions, 49 votes',
          text: '21 voted it hot and 14 trash, a small and split sample',
          quote: false,
          source: { label: 'mw4.gg', href: 'https://mw4.gg/maps/zodiac/' },
        },
        {
          who: 'Beta feedback',
          role: 'Summarised by Timesaver',
          text: 'Dark tunnels and mines got a visibility pass after the beta, and train loot was cut by about 25%',
          quote: false,
          source: { label: 'Timesaver', href: TIMESAVER_S1 },
        },
        {
          who: 'Beta coverage',
          role: 'Upblazed',
          text: 'Players compare one rooftop to the Factory on Rebirth, and argue most about the movement changes',
          quote: false,
          source: { label: 'Upblazed', href: 'https://upblazed.com/guides/mw4-warzone-beta-resurgence-zodiac' },
        },
      ],
      voicesNote: 'No pro or caster views on Zodiac yet, as of 28 Nov 2026',
    },
    {
      id: 'rebirth-island',
      media: 'rebirth',
      view: 'tactical',
      name: 'Rebirth Island',
      mode: 'Resurgence',
      origin: 'Black Ops Cold War · 16 Dec 2020',
      status: 'Returns later in Season 1',
      intro:
        'The island prison map that defined Resurgence, based on Alcatraz, where the Soviet Nova 6 programme was run in Black Ops lore. Fights start right after landing and stay close to mid range, with rooftops, the water tower and the lighthouse giving height. Respawns keep teams fighting through the match.',
      tags: ['Constant fights', 'Short rotations', 'Rooftop control'],
      hero: { slug: 'full', alt: 'Tactical map of the whole of Rebirth Island from above' },
      pois: [
        { name: 'Prison', slug: 'prison-block', note: 'Central hot drop with a basement and the water tower nearby', alt: 'Tactical map of Rebirth Island with the central Prison block highlighted' },
        { name: 'Control Center', slug: 'control-center', note: 'Compact building with fast fights', alt: 'Tactical map of Rebirth Island with Control Center highlighted' },
        { name: 'Headquarters', slug: 'headquarters', note: 'Lighthouse sniping spot', alt: 'Tactical map of Rebirth Island with Headquarters highlighted' },
        { name: 'Harbor', slug: 'harbor', alt: 'Tactical map of Rebirth Island with the Harbor highlighted' },
        { name: 'Chemical Engineering', slug: 'chemical-engineering', note: 'Northeast corner with smokestacks', alt: 'Tactical map of Rebirth Island with Chemical Engineering highlighted' },
        { name: 'Bioweapons Labs', slug: 'bioweapons', note: 'North edge', alt: 'Tactical map of Rebirth Island with the Bioweapons Labs highlighted' },
        { name: 'Living Quarters', slug: 'living-quarters', alt: 'Tactical map of Rebirth Island with Living Quarters highlighted' },
      ],
      poisNote: 'Tactical map views: the lit zone marks each point of interest',
      voices: [
        {
          who: 'TeeP',
          role: 'Warzone pro and streamer, on the 2024 return',
          text: 'I think they did a great job of updating the map',
          quote: true,
          source: {
            label: 'Monster Energy',
            href: 'https://www.monsterenergy.com/en-us/gaming/rebirth-island-is-back-here-are-the-best-places-to-land-on-the-new-warzone-resurgence-map/',
          },
        },
        {
          who: 'PC Gamer',
          role: 'Press',
          text: 'Says Rebirth found the sweet spot between casual and competitive battle royale',
          quote: false,
          source: { label: 'PC Gamer', href: 'https://pcgamer.com/warzones-rebirth-island-makes-battle-royale-fun-again' },
        },
        {
          who: 'JGOD',
          role: 'Content creator',
          text: 'Liked the late-era look for its visibility, but criticised the sun glare',
          quote: false,
          source: { label: 'Charlie Intel', href: 'https://charlieintel.com/jgod-reveals-major-advantage-warzone-2s-ashika-island-has-over-rebirth/225697' },
        },
      ],
    },
  ],
};
