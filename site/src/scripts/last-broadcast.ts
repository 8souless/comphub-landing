// After the film: the "Last broadcast" section. Shows the default channel's last VOD (from /api/live, else the manual
// CONFIG.fallbackVod), plays it inline only after a click (no Twitch iframe before that), and, while the channel is
// live, points back to the live player in the film. Without data it says so plainly and links to the channel's videos.
import type { ChannelStatus, LastVod } from '../lib/live-types';
import { CONFIG, isVodId, vodUrl } from './config';
import { $ } from './dom';
import { fmtDate, fmtDuration, isoDuration } from './format';
import { T } from './i18n';

export type BroadcastKind = 'vod' | 'replay' | 'none';

export interface Broadcast {
  kind: BroadcastKind;
  vod: LastVod | null;
}

const PLAYER = 'https://player.twitch.tv/';
let playing: string | null = null; // id of the VOD whose player is mounted
let wired = false;

/** What the section shows: the API's last VOD, else the manual fallback replay, else nothing. */
export function pickBroadcast(main: ChannelStatus | null, fallbackVod: string): Broadcast {
  if (main && main.lastVod && isVodId(main.lastVod.id)) return { kind: 'vod', vod: main.lastVod };
  if (isVodId(fallbackVod))
    return { kind: 'replay', vod: { id: fallbackVod, title: null, date: null, duration: null, thumbnail: null } };
  return { kind: 'none', vod: null };
}

/** Twitch's VOD embed; `parent` must be the page's own host. Unmuted autoplay is fine: the viewer just clicked. */
export const vodPlayerSrc = (id: string, host: string): string =>
  `${PLAYER}?video=v${encodeURIComponent(id)}&parent=${encodeURIComponent(host)}&autoplay=true`;

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

function stopPlayer(): void {
  playing = null;
  $('#vodPlayer').replaceChildren();
  $('#vodFrame').removeAttribute('data-playing');
}

function startPlayer(): void {
  const id = $('#vodPlay').dataset.vod;
  if (!isVodId(id)) return;
  const f = document.createElement('iframe');
  f.src = vodPlayerSrc(id, location.hostname);
  f.allow = 'autoplay; fullscreen';
  f.allowFullscreen = true;
  f.title = `${T().twPlayer}: ${$('#vodTitle').textContent || ''}`.trim();
  $('#vodPlayer').replaceChildren(f);
  $('#vodFrame').dataset.playing = '';
  playing = id;
  f.focus(); // the play button is gone; keep keyboard focus on the player
}

/** Scrolls back to the middle of the film's live range, where the laptop shows the live channel. */
function goToLivePlayer(): void {
  const live = $('#live');
  const mid = (Number(live.dataset.in) + Number(live.dataset.out)) / 2;
  if (!Number.isFinite(mid)) return;
  scrollTo({ top: (mid / 100) * innerHeight, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

function wire(): void {
  if (wired) return;
  wired = true;
  $('#vodPlay').addEventListener('click', startPlayer);
  $('#twLiveGo').addEventListener('click', goToLivePlayer);
}

function setRow(rowSel: string, text: string, datetime: string): void {
  const row = $(rowSel);
  row.hidden = !text;
  const time = $<HTMLTimeElement>('time', row);
  time.textContent = text;
  if (text) time.dateTime = datetime;
  else time.removeAttribute('datetime');
}

/** Fills the section for the default channel. Safe to call again (new data, language change). */
export function renderLastBroadcast(main: ChannelStatus | null): void {
  wire();
  const t = T(),
    { kind, vod } = pickBroadcast(main, CONFIG.fallbackVod);
  $('#twitch').dataset.state = kind;
  $('#twT').textContent = kind === 'none' ? t.twTitleNone : t.twTitle; // never promise a broadcast we cannot show
  $('#twLive').hidden = !(main && main.live === true);
  // The in-page live player is parked until milestone 3: offer the jump only when its layer is on the page.
  $('#twLiveGo').hidden = $('#live').closest('[hidden]') !== null;

  $('#vodBadge').textContent = kind === 'replay' ? t.twReplay : t.lastTitle;
  $('#vodTitle').textContent = !vod ? t.twNoneH : vod.title || (kind === 'replay' ? t.twReplayTitle : t.lastTitle);
  $('#vodNote').hidden = kind !== 'none';

  setRow('#vodDateRow', vod && vod.date ? fmtDate(vod.date) : '', vod?.date || '');
  setRow('#vodLenRow', fmtDuration(vod?.duration), vod && vod.duration ? isoDuration(vod.duration) : '');

  const poster = $<HTMLImageElement>('#vodPoster'),
    thumb = vod?.thumbnail || '';
  if (thumb && poster.dataset.src !== thumb) {
    poster.dataset.src = thumb;
    poster.removeAttribute('srcset');
    poster.src = thumb;
  } else if (!thumb && poster.dataset.src) {
    delete poster.dataset.src;
    poster.src = poster.dataset.still || poster.src;
    if (poster.dataset.stillSet) poster.srcset = poster.dataset.stillSet;
  }
  poster.classList.toggle('is-thumb', !!thumb);

  const play = $('#vodPlay'),
    open = $<HTMLAnchorElement>('#vodOpen');
  play.hidden = !vod;
  open.hidden = !vod;
  if (vod) {
    play.dataset.vod = vod.id;
    open.href = vodUrl(vod.id);
  } else delete play.dataset.vod;
  if (playing && playing !== vod?.id) stopPlayer();
}
