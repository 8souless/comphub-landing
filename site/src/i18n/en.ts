// English: the reference dictionary. Every other language must have exactly these keys (enforced by the Dict type and tests/i18n.test.ts).
// Keep facts only: CompHub organises, The Last Safe hosts (Discord + WZLabs bot) and streams on Twitch.
export const en = {
  // Loader and hero film
  loading: 'Loading the drop',
  scroll: 'Scroll to drop in',
  heroTag: 'Competitive Call of Duty: Warzone tournaments',
  intro: 'CompHub organises competitive Warzone tournaments, hosted in The Last Safe’s Discord and streamed on Twitch.',
  mapBR: 'Battle royale map',
  mapRes: 'Resurgence map',
  hajin: 'Hajin',
  rebirth: 'Rebirth Island',
  zodiac: 'Zodiac',
  routeDone: 'Route scouted. The match is going live.',

  // Live layer at the end of the film
  liveTitle: 'Live on Twitch',
  chSwitch: 'Channel',
  lastTitle: 'Last broadcast',
  openTwitch: 'Open on Twitch',

  // Shared links and the dock
  watch: 'Watch on Twitch',
  join: 'Join the Discord',
  soon: 'Discord link coming soon',
  lang: 'Language',

  // Last broadcast (Twitch section)
  twTitle: 'Missed it? Catch the last broadcast',
  twWhenB:
    'Tournaments stream live on The Last Safe’s channel. Follow the channel on Twitch to get a notification when a match goes live.',
  twLiveNow: 'The Last Safe is live right now.',
  twLiveGo: 'Watch in the player above',
  twPlayer: 'Twitch player',
  twPlay: 'Play here',
  twReplay: 'Replay',
  twReplayTitle: 'A replay from The Last Safe’s channel',
  twDateL: 'Streamed',
  twLengthL: 'Length',
  twChannelL: 'Channel',
  allVideos: 'All videos on Twitch',

  // Tournaments
  tTitle: 'Tournaments',
  tBody:
    'Tournaments are announced through the WZLabs bot in The Last Safe’s Discord. They appear here as soon as they are posted.',
  tUpcomingH: 'Upcoming',
  tPastH: 'Recent results',
  tNoUpcoming: 'No upcoming tournaments posted right now. Join the Discord to hear about the next one first.',
  stUpcoming: 'Upcoming',
  stLive: 'Live',
  stDone: 'Finished',
  tWhenL: 'Date',
  tHostL: 'Host',
  tWinnerL: 'Winner',
  tTopL: 'Top teams',
  tPts: 'pts',
  tResults: 'Results',
  tDetails: 'Details on WZLabs',
  tSource: 'Schedule and standings from WZLabs.',

  // How it works
  secHowTitle: 'From the Discord to the leaderboard',
  secHowBody: 'Every tournament runs through The Last Safe’s Discord server, from sign-up to the final standings.',
  secStep1T: 'Join the Discord',
  secStep1B: 'Join The Last Safe’s server. New tournaments are announced there first.',
  secStep2T: 'Sign your team up',
  secStep2B:
    'Your captain registers the team through the WZLabs bot. Once staff accept it, you get a private team ticket.',
  secStep3T: 'Play',
  secStep3B: 'Lobby codes arrive in your team ticket before each match. Load in and play.',
  secStep4T: 'Results and leaderboard',
  secStep4B: 'Results go in through the bot, and the standings are posted on the WZLabs leaderboard.',

  // Partnership
  secPartnerTitle: 'CompHub × The Last Safe',
  secPartnerBody:
    'CompHub organises the tournaments. The Last Safe hosts them in its Discord server and streams them on its Twitch channel.',
  secRoomAlt: 'The CompHub Operator in the command room, with the harbour city at dusk behind the window',
  secRoleCompHub: 'Organises the tournaments',
  secRoleTls: 'Hosts them on Discord and streams every match',
  secRoleWzl: 'Its bot takes sign-ups and results, and its site has the leaderboard',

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
  tEmptyNews: 'New tournaments are announced in The Last Safe’s Discord',
  twTitleNone: 'Past matches on Twitch',
  twNoneH: 'Every past broadcast is on Twitch',
  twNoneNote: 'The Last Safe keeps its streamed matches on its Twitch videos page.',

  // --- wave2 ---
  liveOffTitle: 'Off air. The next match is announced in Discord',
  liveUnknownTitle: 'Matches stream live on Twitch',
  liveLoad: 'Load the Twitch player',
  liveChecking: 'Checking the channel…',
};

export type Dict = Record<keyof typeof en, string>;
export type DictKey = keyof Dict;
