// English: the reference dictionary. Every other language must have exactly these keys (enforced by the Dict type and tests/i18n.test.ts).
// Keep facts only: CompHub organises, The Last Safe runs the tournaments (its Discord and platform) and streams them.
// Never name the tournament platform's provider on the page.
export const en = {
  // Hero
  heroTag: 'Competitive Call of Duty: Warzone tournaments',
  heroHost: 'Hosted by The Last Safe',
  heroCircuits: 'Circuits',
  heroJoin: 'Join The Last Safe on Discord',
  heroNext: 'See the tournaments',

  // Live status and the monitor section
  liveTitle: 'Live on Twitch',
  lastTitle: 'Last broadcast',
  openTwitch: 'Open on Twitch',

  // Shared links and the dock
  watch: 'Watch on Twitch',
  join: 'Join the Discord',
  soon: 'Discord link coming soon',
  lang: 'Language',

  // Last broadcast (Twitch section)
  twTitle: 'Missed it? Catch the last broadcast',
  twFollow: 'Follow on Twitch',
  twStatusLive: 'Live now',
  twStatusOff: 'Offline',
  twWatchLive: 'Watch live here',
  twClose: 'Close player',
  twWhenB:
    'The Last Safe runs CompHub’s tournaments and streams every match on its Twitch channel. Follow it to get a ping when the next one goes live.',
  twPlayer: 'Twitch player',
  twPlay: 'Play here',
  twReplay: 'Replay',
  twReplayTitle: 'A replay from The Last Safe’s channel',
  twDateL: 'Streamed',
  twLengthL: 'Length',
  allVideos: 'All videos on Twitch',

  // Tournaments
  tTitle: 'Tournaments',
  tBody:
    'Two circuits, both run by The Last Safe. New dates go up in its Discord first, and results land here once the last game is played.',
  tPastH: 'Recent results',
  tCount: '{n} results',
  tNoResults: 'No results yet in this circuit.',
  wzTitle: 'Latest from Warzone',
  wzBody: 'Patch notes and news, straight from the official Call of Duty blog.',
  wzPatch: 'Patch notes',
  wzNews: 'News',
  wzAll: 'All Warzone news',
  tNoUpcoming: 'No date is set yet. The next one goes up in The Last Safe’s Discord first.',
  stLive: 'Live',
  tPts: 'pts',
  tResults: 'Standings',
  tDetails: 'Event page',
  tSource: 'Schedules and standings come from The Last Safe’s tournament platform.',
  tFilter: 'Show circuit',
  tAll: 'All',
  tNextH: 'Next up',
  tWonBy: 'Won by',
  tlsDesc: 'The Last Safe’s own events: the Privata dei Soldati and matches with other Italian orgs.',
  beruDesc: 'Scrims run with Beru, including the BNC series and the Italian org scrims.',
  fmtSolos: 'Solos',
  fmtDuos: 'Duos',
  fmtTrios: 'Trios',
  fmtQuads: 'Quads',
  fmtGames: '{n} games',
  fmtTeams: '{n} teams',
  fmtMp: 'Match point {n}',
  tEnter: 'Enter through the Discord',

  // How it works
  secHowTitle: 'From the Discord to the leaderboard',
  secHowBody: 'Every tournament runs through The Last Safe’s Discord server, from sign-up to the final standings.',
  secStep1T: 'Join the Discord',
  secStep1B: 'Join The Last Safe’s server. New tournaments are announced there first.',
  secStep2T: 'Sign your team up',
  secStep2B: 'Your captain signs the team up in the Discord. Once staff accept it, you get a private team ticket.',
  secStep3T: 'Play',
  secStep3B: 'Lobby codes arrive in your team ticket before each match. Load in and play.',
  secStep4T: 'Results and leaderboard',
  secStep4B: 'Results come in after every game, and the final standings go up on the tournament page.',

  // Partnership
  secPartnerTitle: 'CompHub × The Last Safe',
  secPartnerBody:
    'CompHub organises the tournaments. The Last Safe hosts them in its Discord server and streams them on its Twitch channel.',
  secRoomAlt: 'The CompHub Operator in the command room, with the harbour city at dusk behind the window',
  secRoleCompHub: 'Organises the tournaments',
  secRoleTls: 'Hosts them on Discord and streams every match',

  // Call to action and player hub
  secCtaTitle: 'Play in the next one, or watch it live',
  secCtaBody: 'Join the Discord to sign your team up, or follow the matches on Twitch.',
  secJoinSub: 'The Last Safe’s server',
  secWatchSub: 'The Last Safe’s channel',
  secHubTitle: 'Player hub',
  secHubTag: 'Coming soon',
  secHubLine: 'A page for your own stats and match history.',

  // Footer
  secFootNav: 'Footer links',
  secTop: 'Back to top',
  disclaimer:
    'CompHub is an independent tournament organiser and is not affiliated with, sponsored or endorsed by Activision Publishing, Inc. Call of Duty and Warzone are trademarks of Activision Publishing, Inc. All artwork on this page is original.',

  // --- wave1 ---
  skipT: 'Skip to tournaments',
  h1: 'CompHub, competitive Call of Duty: Warzone tournaments',
  metaTitle: 'CompHub · Competitive Warzone tournaments',
  metaDesc:
    'CompHub organises competitive Call of Duty: Warzone tournaments. The Last Safe hosts them in its Discord and streams them on Twitch.',
  ogDesc: 'Competitive Warzone tournaments, hosted in The Last Safe’s Discord and streamed on Twitch.',
  newTab: '(opens in a new tab)',
  twTitleNone: 'Past matches on Twitch',
  twNoneH: 'Every past broadcast is on Twitch',
  twNoneNote: 'The Last Safe keeps its streamed matches on its Twitch videos page.',

  // --- wave2 ---
};

export type Dict = Record<keyof typeof en, string>;
export type DictKey = keyof Dict;
