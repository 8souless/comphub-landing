// Live status + last broadcast (from /api/live): channel switcher, status line, "now playing" and the "Missed it?" card.
import type { ChannelStatus, LiveResponse } from '../lib/live-types';
import { CONFIG, LOGIN, channels, isVodId, mainChannel, twitchUrl, vodUrl } from './config';
import { $, $$, el } from './dom';
import { fmtDate } from './format';
import { T } from './i18n';
import { takeTournaments } from './tournaments';

export interface Playback {
  channel: string;
  /** VOD id to play instead of the live channel. */
  vod?: string;
  title?: string | null;
  date?: string | null;
  /** Manual fallback VOD to swap to if Twitch reports the channel offline (no keys case). */
  detect?: string;
}

export interface NowVod {
  title: string | null | undefined;
  date: string | null | undefined;
}

let liveData: Partial<LiveResponse> | null = null;
let channel = mainChannel;
let nowVod: NowVod | null = null; // set while the laptop shows a last broadcast

export const currentChannel = (): string => channel;
export const getNowVod = (): NowVod | null => nowVod;
export const setNowVod = (v: NowVod | null): void => {
  nowVod = v;
};

const chData = (n: string): ChannelStatus | null =>
  ((liveData && Array.isArray(liveData.channels) ? liveData.channels : []) as ChannelStatus[]).find(
    (c) => c && c.name === n,
  ) || null;

/** What the laptop plays for channel n: the live channel, or (offline) its last broadcast. */
export function playback(n: string): Playback {
  const c = chData(n),
    fb = n === mainChannel && isVodId(CONFIG.fallbackVod) ? CONFIG.fallbackVod : '';
  if (c && c.live === false) {
    if (c.lastVod && isVodId(c.lastVod.id))
      return { channel: n, vod: c.lastVod.id, title: c.lastVod.title, date: c.lastVod.date };
    if (fb) return { channel: n, vod: fb };
  }
  // No keys / unknown status: play the channel and, if a manual VOD is set, swap to it when Twitch says offline.
  return { channel: n, detect: (!c || c.live == null) && fb ? fb : '' };
}

function renderSwitcher(): void {
  const box = $('#chSwitch'),
    t = T();
  box.setAttribute('aria-label', t.chSwitch);
  box.replaceChildren(
    ...channels.map((n) => {
      const c = chData(n),
        b = el('button', 'ch');
      b.type = 'button';
      b.dataset.ch = n;
      b.dataset.state = c && c.live === true ? 'live' : c && c.live === false ? 'offline' : 'unknown';
      b.setAttribute('aria-pressed', String(n === channel));
      b.append(el('i'), el('span', '', n));
      return b;
    }),
  );
}

function renderVodCard(): void {
  const t = T();
  const main = chData(mainChannel);
  const v =
    main && main.lastVod && isVodId(main.lastVod.id)
      ? main.lastVod
      : isVodId(CONFIG.fallbackVod)
        ? { id: CONFIG.fallbackVod, title: null, date: null }
        : null;
  if (!v) return;
  $('#vodTitle').textContent = v.title || t.lastTitle;
  $('#vodMeta').textContent = v.date ? fmtDate(v.date) : '';
  const a = $<HTMLAnchorElement>('#vodLink');
  a.href = vodUrl(v.id);
  $('span', a).textContent = t.vodWatch;
}

export function renderLive(): void {
  const t = T(),
    c = chData(channel),
    st = $('#liveStatus');
  const state = c && c.live === true ? 'live' : (c && c.live === false) || nowVod ? 'offline' : 'unknown';
  st.dataset.state = state;
  $('span', st).textContent = state === 'live' ? t.statusLive : state === 'offline' ? t.statusOff : t.statusUnknown;
  renderSwitcher();
  $$<HTMLAnchorElement>('#live [data-link="twitch"]').forEach((a) => (a.href = twitchUrl(channel)));
  const np = $('#nowPlaying');
  if (nowVod) {
    np.hidden = false;
    $('b', np).textContent = t.lastTitle;
    $('span', np).textContent = [nowVod.title, nowVod.date && fmtDate(nowVod.date)].filter(Boolean).join(' · ');
  } else np.hidden = true;
  // "Missed it?" card: the default channel's last broadcast
  renderVodCard();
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
