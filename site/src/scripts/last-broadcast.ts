// The Last Safe section: the monitor's picture and Play, the heading, live status and the last broadcast's details.
// Play loads Twitch (never before): on the monitor itself when it is big enough on screen, otherwise in a player that
// opens out of the monitor (a modal <dialog>: Esc or Close returns focus to Play).
import type { ChannelStatus, LastVod } from '../lib/live-types';
import { CONFIG, isVodId, mainChannel, vodUrl } from './config';
import { $ } from './dom';
import { fmtDate, fmtDuration, isoDuration } from './format';
import { T } from './i18n';
import { headingKey, playerSrc, screenPicture, type LiveState } from './live-screen';
import { initMonitor, playerInside } from './monitor';

export type BroadcastKind = 'vod' | 'replay' | 'none';

export interface Broadcast {
  kind: BroadcastKind;
  vod: LastVod | null;
}

/** What the section shows: the API's last VOD, else the manual fallback replay, else nothing. */
export function pickBroadcast(main: ChannelStatus | null, fallbackVod: string): Broadcast {
  if (main && main.lastVod && isVodId(main.lastVod.id)) return { kind: 'vod', vod: main.lastVod };
  if (isVodId(fallbackVod))
    return { kind: 'replay', vod: { id: fallbackVod, title: null, date: null, duration: null, thumbnail: null } };
  return { kind: 'none', vod: null };
}

let src: string | null = null; // what Play loads now
let mounted: string | null = null; // what is playing now, if anything
let wired = false;

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

function frame(url: string): HTMLIFrameElement {
  const f = document.createElement('iframe');
  f.src = url;
  f.allow = 'autoplay; fullscreen';
  f.allowFullscreen = true;
  f.title = `${T().twPlayer}: ${$('#vodTitle').textContent || ''}`.trim();
  return f;
}

function stop(): void {
  mounted = null;
  $('#vodPlayer').replaceChildren();
  $('#sheetPlayer').replaceChildren();
  $('#scene').removeAttribute('data-playing');
  $('#vodStop').hidden = true;
  const sheet = $<HTMLDialogElement>('#playerSheet');
  if (sheet.open) sheet.close();
}

/** Focus after the player goes away: Play if it is still there, else the section heading. */
function refocus(): void {
  const playBtn = $('#vodPlay');
  (playBtn.hidden ? $('#twT') : playBtn).focus();
}

/** Opens the player out of the monitor: the sheet grows from the screen's on-screen box. */
function openSheet(url: string): void {
  const sheet = $<HTMLDialogElement>('#playerSheet'),
    box = $('#sheetBox');
  $('#sheetPlayer').replaceChildren(frame(url));
  sheet.showModal();
  if (reducedMotion()) return;
  const from = $('#screenSurface').getBoundingClientRect(),
    to = box.getBoundingClientRect();
  if (!from.width || !to.width) return;
  const dx = from.left + from.width / 2 - (to.left + to.width / 2),
    dy = from.top + from.height / 2 - (to.top + to.height / 2);
  box.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`, opacity: 0.4 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
}

function play(): void {
  if (!src) return;
  mounted = src;
  if (playerInside()) {
    $('#vodPlayer').replaceChildren(frame(src));
    $('#scene').dataset.playing = '';
    $('#vodStop').hidden = false;
    $<HTMLIFrameElement>('#vodPlayer iframe').focus();
  } else openSheet(src);
}

function wire(): void {
  if (wired) return;
  wired = true;
  initMonitor();
  $('#vodPlay').addEventListener('click', play);
  const sheet = $<HTMLDialogElement>('#playerSheet');
  $('#sheetClose').addEventListener('click', () => sheet.close());
  $('#vodStop').addEventListener('click', () => {
    stop();
    refocus();
  });
  // Closing the sheet (Close, Esc) stops the player and hands focus back.
  sheet.addEventListener('close', () => {
    $('#sheetPlayer').replaceChildren();
    if (mounted && !$('#scene').hasAttribute('data-playing')) mounted = null;
    refocus();
  });
}

function setRow(rowSel: string, text: string, datetime: string): void {
  const row = $(rowSel);
  row.hidden = !text;
  const time = $<HTMLTimeElement>('time', row);
  time.textContent = text;
  if (text) time.dateTime = datetime;
  else time.removeAttribute('datetime');
}

function setPicture(url: string): void {
  for (const id of ['#vodPoster', '#screenSpillImg']) {
    const img = $<HTMLImageElement>(id);
    if (img.getAttribute('src') !== url) img.src = url;
  }
}

/** Fills the section for The Last Safe's channel. Safe to call again (new data, language change). */
export function renderLastBroadcast(main: ChannelStatus | null, state: LiveState): void {
  wire();
  const t = T(),
    { kind, vod } = pickBroadcast(main, CONFIG.fallbackVod);
  const section = $('#twitch');
  section.dataset.state = kind;
  section.dataset.live = state;
  $('#twT').textContent = t[headingKey(state, !!vod)];

  const status = $('#twStatus');
  status.hidden = state === 'unknown';
  $('span', status).textContent = state === 'live' ? t.twStatusLive : t.twStatusOff;

  $('#vodBadge').textContent = kind === 'replay' ? t.twReplay : t.lastTitle;
  $('#vodTitle').textContent = !vod ? t.twNoneH : vod.title || (kind === 'replay' ? t.twReplayTitle : t.lastTitle);
  $('#vodNote').hidden = kind !== 'none';
  setRow('#vodDateRow', vod && vod.date ? fmtDate(vod.date) : '', vod?.date || '');
  setRow('#vodLenRow', fmtDuration(vod?.duration), vod && vod.duration ? isoDuration(vod.duration) : '');

  setPicture(screenPicture(state, mainChannel, vod?.thumbnail));

  src = playerSrc(state, mainChannel, vod?.id ?? null, location.hostname);
  const playBtn = $('#vodPlay');
  playBtn.hidden = !src;
  const label = state === 'live' ? t.twWatchLive : t.twPlay;
  $('span.lbl', playBtn).textContent = label;
  // The name starts with the visible words and adds what plays, so it makes sense on its own.
  playBtn.setAttribute('aria-label', `${label}: ${$('#vodTitle').textContent || ''}`);
  // A running player follows the page language too.
  for (const f of document.querySelectorAll<HTMLIFrameElement>('#vodPlayer iframe, #sheetPlayer iframe'))
    f.title = `${t.twPlayer}: ${$('#vodTitle').textContent || ''}`.trim();

  const open = $<HTMLAnchorElement>('#vodOpen');
  open.hidden = !vod;
  if (vod) open.href = vodUrl(vod.id);
  if (mounted && mounted !== src) stop();
}
