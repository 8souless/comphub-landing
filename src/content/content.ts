// One typed object feeds every act of the page. English only for now: add a locale by
// adding a key to `content` and widening `Locale`.
// Copy rules: competitive Warzone tournaments, nothing about money, only the Operator
// and the chibi appear, short plain sentences.

import { MAPS, type MapsContent } from './maps';

export type Locale = 'en';

export type SectionKey = 'what' | 'tournaments' | 'maps' | 'faq' | 'partners' | 'join';

export interface Link {
  label: string;
  href: string;
}

export interface Content {
  title: string;
  tab: string;
  description: string;
  word: { comp: string; hub: string };
  heroTitle: string;
  heroBody: string;
  /** Bottom corner meta labels of the hero (mono). */
  heroMeta: { host: string; scroll: string };
  nav: { label: string; href: string; go?: 's2' | 'h1' }[];
  captions: { num: string; lines: [string, string] }[];
  s2: { title: string[]; paragraph: string; cards: { label: string; href: string; hint?: string }[] };
  live: { liveLabel: string; lastLabel: string; empty: string; offline: string; watchCta: string };
  aria: { home: string; menu: string; play: string };
  // Added for the full page.
  ctas: { primary: Link & { external: true }; secondary: Link & { external: true } };
  desk: {
    kicker: string;
    title: string;
    paragraph: string;
    emotes: { label: string; hint: string }[];
    story: { title: string; paragraphs: string[] };
    annotations: { index: string; label: string; title: string; text: string }[];
    secondary: Link & { external: true };
  };
  /** Maps act: typed and sourced in src/content/maps.ts (docs/research/maps.md). */
  maps: MapsContent;
  whatIs: { kicker: string; title: string; paragraph: string; items: { index: string; label: string; title: string; text: string }[]; cta: Link };
  finalCta: { title: string; body: string; primary: Link & { external: true }; secondary: Link & { external: true } };
  faq: { kicker: string; title: string; items: { q: string; a: string }[]; cta: Link & { external: true } };
  partners: {
    kicker: string;
    title: string;
    items: { name: string; label: string; text: string; href: string; cta: string; logo?: { src: string; width: number; height: number } }[];
  };
  footer: { disclaimer: string; tagline: string };
  /** Tournaments act copy (the event data itself comes from /api/tournaments). */
  tournaments: {
    title: string;
    lead: string;
    seriesTitle: string;
    pastTitle: string;
    pastLead: string;
    credit: string;
    allEvents: string;
  };
  /** Corner meta labels per section (mono): index + name top-left, aside top-right. */
  sectionMeta: Record<SectionKey, { index: string; label: string; aside: string }>;
  anchors: { id: string; label: string }[];
}

export const ANCHORS = ['top', 'rooftop', 'watch', 'what', 'tournaments', 'desk', 'maps', 'faq', 'partners', 'footer'] as const;

export const TWITCH_URL = 'https://www.twitch.tv/thelastsafe';
export const WZLABS_URL = 'https://wzlabs.it';
// The Last Safe's Discord invite, taken from the original site's config.
export const DISCORD_URL = 'https://discord.com/invite/PmqbyY7yVA';

const en: Content = {
  title: 'CompHub',
  tab: 'CompHub | Competitive Warzone tournaments',
  description:
    'CompHub runs competitive Call of Duty: Warzone tournaments. The Last Safe hosts them and streams every match live on Twitch.',
  word: { comp: 'COMP', hub: 'HUB' },
  heroTitle: 'Warzone competition, run like a broadcast',
  heroBody: 'Competitive Warzone tournaments, hosted by The Last Safe and streamed live on Twitch.',
  heroMeta: { host: 'Hosted by The Last Safe', scroll: 'Scroll' },
  ctas: {
    primary: { label: 'Join CompHub', href: DISCORD_URL, external: true },
    secondary: { label: 'Watch live', href: TWITCH_URL, external: true },
  },
  nav: [
    { label: 'Tournaments', href: '#rooftop', go: 's2' },
    { label: 'Watch', href: '#watch', go: 's2' },
    { label: 'Maps', href: '#maps' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Partners', href: '#partners' },
  ],
  captions: [
    { num: '01', lines: ['Hosted by', 'The Last Safe.'] },
    { num: '02', lines: ['Every match is', 'streamed live.'] },
    { num: '03', lines: ['Register your team', 'in the Discord.'] },
    { num: '04', lines: ['Standings posted', 'on WZLabs.'] },
  ],
  s2: {
    title: ['Built for', 'Warzone', 'tournaments.'],
    paragraph:
      'CompHub sets the dates. The Last Safe hosts the lobbies and streams every match on Twitch. Standings are published on WZLabs.',
    cards: [
      { label: 'Tournaments', href: '#tournaments', hint: 'Schedule and results' },
      { label: 'Watch', href: '#watch', hint: 'Live or latest broadcast' },
      { label: 'Desk', href: '#desk', hint: 'The live desk view' },
    ],
  },
  live: {
    liveLabel: 'Live now',
    lastLabel: 'Last broadcast',
    empty: 'Latest broadcast',
    offline: 'Offline right now. Here is the last broadcast.',
    watchCta: 'Open on Twitch',
  },
  aria: { home: 'CompHub home', menu: 'Menu', play: 'Play film' },
  desk: {
    kicker: 'Watch',
    title: 'The desk is always on',
    paragraph:
      'When a tournament is live, the stream plays here. When it is not, you get the last broadcast from The Last Safe.',
    emotes: [
      { label: 'Ready', hint: 'The chibi gives a thumbs up' },
      { label: 'GG', hint: 'The chibi jumps' },
      { label: 'Wave', hint: 'The chibi waves' },
    ],
    story: {
      title: 'Who is the Operator?',
      paragraphs: [
        'The Operator is the soldier behind CompHub. He keeps the board, watches the lobbies and calls the start.',
        'CompHub decides when each tournament takes place. The Last Safe hosts it in its Discord, with sign ups, lobby codes and results handled by the WZLabs bot.',
        'Every match is streamed on Twitch. Every standing is published once the last game is played.',
        'The small one on the desk is his chibi. It is there for the good games.',
      ],
    },
    annotations: [
      { index: '01', label: 'Screen', title: 'The broadcast screen', text: 'Press play to open The Last Safe on Twitch without leaving the page.' },
      { index: '02', label: 'Status', title: 'The status line', text: 'It says live when a match is on and shows the last broadcast when it is not.' },
      { index: '03', label: 'Mascot', title: 'The chibi', text: 'It sits beside the PC and waves for the good games.' },
    ],
    secondary: { label: 'Open on Twitch', href: TWITCH_URL, external: true },
  },
  maps: MAPS,
  whatIs: {
    kicker: 'What CompHub is',
    title: 'The schedule, the stream and the standings',
    paragraph:
      'CompHub is where competitive Call of Duty: Warzone is organised and watched. The Last Safe hosts the lobbies and streams every match live on Twitch.',
    items: [
      {
        index: '01',
        label: 'Schedule',
        title: 'One schedule',
        text: 'Every tournament date and start time, shown in your own time zone.',
      },
      {
        index: '02',
        label: 'Twitch',
        title: 'Streamed live',
        text: 'The Last Safe casts each match on Twitch, with the desk view on screen.',
      },
      {
        index: '03',
        label: 'WZLabs',
        title: 'Results on WZLabs',
        text: 'Standings and final results are published on WZLabs after each event.',
      },
    ],
    cta: { label: 'See tournaments', href: '#tournaments' },
  },
  finalCta: {
    title: 'Next match starts on Twitch',
    body: 'Join the Discord to register your team, or watch the stream and follow the standings.',
    primary: { label: 'Join CompHub', href: DISCORD_URL, external: true },
    secondary: { label: 'Watch live', href: TWITCH_URL, external: true },
  },
  faq: {
    kicker: 'FAQ',
    title: 'Questions players ask',
    items: [
      {
        q: 'What is CompHub?',
        a: 'CompHub is the home of competitive Call of Duty: Warzone tournaments hosted by The Last Safe. It shows the schedule, the live stream and where the results are published.',
      },
      {
        q: 'How do tournaments work?',
        a: 'Teams register in The Last Safe’s Discord and get lobby codes there. Matches are streamed on Twitch, and standings are published once the last game is played.',
      },
      {
        q: 'Are there entry fees or prizes?',
        a: 'No. There are no wagers, no entry fees and no prizes. Teams play for the standings.',
      },
      {
        q: 'How do I join?',
        a: 'Join The Last Safe’s Discord and register your team there. Staff accept it and open a private team ticket for you.',
      },
      {
        q: 'Who runs CompHub?',
        a: 'CompHub decides when each tournament takes place. The Last Safe hosts it, and the tournament data comes from WZLabs, where standings are published.',
      },
      {
        q: 'Which formats are played?',
        a: 'Solos, duos, trios and quads, depending on the tournament. The format is listed on each event.',
      },
      {
        q: 'Where can I watch?',
        a: 'On The Last Safe’s Twitch channel. Matches go out live, and past broadcasts stay on its videos page.',
      },
      {
        q: 'Is CompHub affiliated with Activision?',
        a: 'No. CompHub is independent and is not affiliated with, sponsored or endorsed by Activision Publishing, Inc.',
      },
    ],
    cta: { label: 'Ask in the Discord', href: DISCORD_URL, external: true },
  },
  partners: {
    kicker: 'Partners',
    title: 'Hosted by The Last Safe, data from WZLabs',
    items: [
      {
        name: 'The Last Safe',
        label: 'Host',
        text: 'Twitch streamers who host the tournaments and stream every match.',
        href: TWITCH_URL,
        cta: 'Watch on Twitch',
        logo: { src: '/media/brand/tls.webp', width: 256, height: 256 },
      },
      {
        name: 'WZLabs',
        label: 'Data',
        text: 'The platform where tournaments are posted and results are published.',
        href: WZLABS_URL,
        cta: 'Open WZLabs',
      },
    ],
  },
  footer: {
    disclaimer:
      'CompHub is independent and is not affiliated with, sponsored or endorsed by Activision Publishing, Inc.',
    tagline: 'Competitive Warzone, run properly',
  },
  tournaments: {
    title: 'Upcoming Warzone tournaments',
    lead: 'Every BERU and The Last Safe event, in your time zone.',
    seriesTitle: 'By series',
    pastTitle: 'Past events',
    pastLead: 'Rewatch the broadcast. Results stay on WZLabs.',
    credit: 'Powered by WZLabs',
    allEvents: 'All tournaments',
  },
  sectionMeta: {
    what: { index: '02', label: 'What', aside: 'Twitch · Discord · WZLabs' },
    tournaments: { index: '03', label: 'Tournaments', aside: 'The Last Safe · BERU' },
    maps: { index: '05', label: 'Maps', aside: 'Battle royale · Resurgence' },
    faq: { index: '06', label: 'FAQ', aside: 'Formats, joining, watching' },
    partners: { index: '07', label: 'Partners', aside: 'Host · Data' },
    join: { index: '08', label: 'Join', aside: 'Discord · Twitch' },
  },
  anchors: [
    { id: 'top', label: 'Home' },
    { id: 'rooftop', label: 'Tournaments' },
    { id: 'watch', label: 'Watch' },
    { id: 'what', label: 'What' },
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'desk', label: 'Desk' },
    { id: 'maps', label: 'Maps' },
    { id: 'faq', label: 'FAQ' },
    { id: 'partners', label: 'Partners' },
    { id: 'footer', label: 'Footer' },
  ],
};

export const content: Readonly<Record<Locale, Content>> = { en };

export function getContent(locale: Locale = 'en'): Readonly<Content> {
  return content[locale] ?? content.en;
}

// Kept for the existing components.
export const CONTENT: Readonly<Content> = content.en;
