// Copy for the tournaments act (v4 layout). Lives outside content.ts on purpose; the URLs still come from there.
// Sentence case, no trailing periods on headings, labels or actions.
import { DISCORD_URL, TWITCH_URL } from './content';

export interface PartnerChannel {
  name: string;
  href: string;
}

/** Partner channels with a known Twitch URL in the codebase. BERU has none yet, so it is not linked (never invent one). */
export const PARTNER_CHANNELS: readonly PartnerChannel[] = [{ name: 'The Last Safe', href: TWITCH_URL }];

export const TOURNAMENTS_COPY = {
  title: 'Upcoming Warzone tournaments',
  lead: 'Every BERU and The Last Safe event in your time zone, with the broadcasts of past ones below.',
  empty: {
    title: 'No tournaments on the calendar yet',
    body: 'New events are announced in the CompHub Discord first, and every match is streamed by our partners.',
    discord: {
      label: 'Discord',
      title: 'Check the Discord for upcoming tournaments',
      note: 'Announcements, sign-ups and rules',
      href: DISCORD_URL,
    },
    twitch: {
      label: 'Twitch',
      title: 'Follow our partners on Twitch',
      note: 'Go live alerts for every broadcast',
    },
  },
  error: { title: 'Tournaments did not load', retry: 'Try again', open: 'Open WZLabs' },
  past: {
    title: 'Past partner events',
    lead: 'TLS and BERU tournaments, rewatchable on Twitch. Results stay on WZLabs',
    prev: 'Previous event',
    next: 'Next event',
    region: 'Past partner events',
    watch: 'Watch VOD',
    event: 'Event page',
    noVod: 'No broadcast archived',
  },
} as const;

/** Spoken summary when nothing is scheduled (the aria-live status). */
export const EMPTY_ANNOUNCE = 'No tournaments on the calendar yet. Check the CompHub Discord for upcoming tournaments.';
