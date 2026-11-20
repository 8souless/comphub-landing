// Live status + last broadcast (from /api/live): channel switcher, the in-film screen's heading, "now playing" and the
// after-film "Last broadcast" section (src/scripts/last-broadcast.ts).
import type { ChannelStatus, LiveResponse } from '../lib/live-types';
import { CONFIG, LOGIN, channels, isVodId, mainChannel, twitchUrl } from './config';
import { $, $$, el } from './dom';
import { fmtDate } from './format';
import { T } from './i18n';
import { renderLastBroadcast } from './last-broadcast';
import { headingKey, liveStateOf, type LiveState } from './live-screen';
import { takeTournaments } from './tournaments';

export interface NowVod {
  title: string | null | undefined;
  date: string | null | undefined;
}

let liveData: Partial<LiveResponse> | null = null;
let channel = mainChannel;
let nowVod: NowVod | null = null; // set while the in-film screen plays a last broadcast
const seen = new Map<string, boolean>(); // what the Twitch player reported, for when /api/live cannot say

export const currentChannel = (): string => channel;
export const getNowVod = (): NowVod | null => nowVod;
export const setNowVod = (v: NowVod | null): void => {
  nowVod = v;
};

const chData = (n: string): ChannelStatus | null =>
  ((liveData && Array.isArray(liveData.channels) ? liveData.channels : []) as ChannelStatus[]).find(
    (c) => c && c.name === n,
  ) || null;

/** Live state of channel n: /api/live first, then what the Twitch player reported. */
export const liveState = (n: string = channel): LiveState => liveStateOf(chData(n)?.live, seen.get(n));

/** Thumbnail of channel n's last broadcast, if /api/live knows one. */
export const lastVodThumb = (n: string): string | null => chData(n)?.lastVod?.thumbnail ?? null;

/** Manual fallback VOD (CONFIG.fallbackVod) for the default channel, or ''. */
export const fallbackVodFor = (n: string): string =>
  n === mainChannel && isVodId(CONFIG.fallbackVod) ? CONFIG.fallbackVod : '';

/** Records what the Twitch player said about channel n (ONLINE / OFFLINE) and redraws. */
export function markSeen(n: string, live: boolean): void {
  seen.set(n, live);
  renderLive();
}

function renderSwitcher(): void {
  const box = $('#chSwitch'),
    t = T();
  box.setAttribute('aria-label', t.chSwitch);
  box.replaceChildren(
    ...channels.map((n) => {
      const b = el('button', 'ch');
      b.type = 'button';
      b.dataset.ch = n;
      b.dataset.state = liveState(n);
      b.setAttribute('aria-pressed', String(n === channel));
      b.append(el('i'), el('span', '', n));
      return b;
    }),
  );
}

export function renderLive(): void {
  const t = T(),
    state = liveState();
  $('#live').dataset.state = state;
  $('#liveT span').textContent = t[headingKey(state)];
  renderSwitcher();
  $$<HTMLAnchorElement>('#live [data-link="twitch"]').forEach((a) => (a.href = twitchUrl(channel)));
  const np = $('#nowPlaying');
  if (nowVod) {
    np.hidden = false;
    $('b', np).textContent = t.lastTitle;
    $('span', np).textContent = [nowVod.title, nowVod.date && fmtDate(nowVod.date)].filter(Boolean).join(' · ');
  } else np.hidden = true;
  // After-film section: the default channel's last broadcast
  renderLastBroadcast(chData(mainChannel));
}

function takeLive(d: unknown): void {
  if (!d || typeof d !== 'object') return;
  liveData = d as Partial<LiveResponse>;
  // channels from TWITCH_CHANNELS join the switcher
  for (const c of Array.isArray(liveData.channels) ? liveData.channels : [])
    if (c && LOGIN.test(c.name) && !channels.includes(c.name)) channels.push(c.name);
  takeTournaments(liveData.tournaments);
  renderLive();
}

/** Channel switcher clicks. */
export function initSwitcher(): void {
  $('#chSwitch').addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest<HTMLButtonElement>('button[data-ch]');
    if (!b || !b.dataset.ch || b.dataset.ch === channel) return;
    channel = b.dataset.ch;
    renderLive();
  });
}

/** One request to /api/live. If it fails (e.g. plain static preview), the page keeps its neutral copy. */
export function fetchLive(): void {
  if (!CONFIG.liveApi || location.protocol === 'file:') return;
  fetch(CONFIG.liveApi, { headers: { accept: 'application/json' } })
    .then((r) => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null))
    .then(takeLive)
    .catch(() => {
      // network/API failure: keep the neutral state on purpose
    });
}
