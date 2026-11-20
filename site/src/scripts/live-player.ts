// Live: what sits on the film's in-film screen (rect from CONFIG.screen). Nothing covers the player.
// The Twitch player is mounted only when the channel is live, or after the visitor clicks "Load" while the state is
// unknown, and only while the live layer is visible (mounting a hidden autoplay player makes Twitch warn and stall).
// Otherwise the screen holds an in-world poster (src/scripts/live-screen.ts decides which).
import { CONFIG } from './config';
import { $, el } from './dom';
import { T } from './i18n';
import { currentChannel, fallbackVodFor, lastVodThumb, liveState, markSeen, renderLive, setNowVod } from './live';
import { posterSrc, screenMode } from './live-screen';

interface TwitchPlayer {
  addEventListener(event: string, cb: () => void): void;
  setVideo(id: string, timestamp: number): void;
}
interface TwitchEmbed {
  Player: {
    new (host: HTMLElement, opts: Record<string, unknown>): TwitchPlayer;
    ONLINE: string;
    OFFLINE: string;
  };
}
declare global {
  interface Window {
    Twitch?: TwitchEmbed;
  }
}

const FRAME_W = 1280;
const FRAME_H = 720;
const TWITCH_MIN_W = 400; // Twitch's player needs at least 400×300
const PHONE_MAX = 760;
const TWITCH_JS = 'https://player.twitch.tv/js/embed/v1.js';
const CHECK_TIMEOUT_MS = 8000; // if Twitch never says ONLINE/OFFLINE, stop covering the player after this

const screen = (): HTMLElement => $('#screen');
let playerKey = ''; // what the screen currently holds, e.g. 'player:thelastsafe:live' or 'poster:thelastsafe:offline'
const requested = new Set<string>(); // channels the visitor asked to load while their state was unknown

/** Forces the poster to be rebuilt (e.g. after a language change re-labels its button). */
export function resetPosterKey(): void {
  if (playerKey.startsWith('poster')) playerKey = '';
}

const frameRect = () => {
  const vw = innerWidth,
    vhpx = innerHeight,
    s = Math.max(vw / FRAME_W, vhpx / FRAME_H);
  const ox = (vw - FRAME_W * s) / 2,
    oy = (vhpx - FRAME_H * s) / 2,
    r = CONFIG.screen;
  return { x: ox + r.x * s, y: oy + r.y * s, w: r.w * s, h: r.h * s, s, oy };
};

/** Positions the screen, the heading above it and the action bar below it. Returns true on small screens. */
export function placeScreen(): boolean {
  const scr = screen(),
    head = $('#liveHead'),
    liveBar = $('#liveBar');
  const fr = frameRect();
  let { x, y, w, h } = fr;
  const small = w < TWITCH_MIN_W || innerWidth < PHONE_MAX || x < 8;
  const g = Math.max(16, Math.min(56, innerWidth * 0.04));
  if (small) {
    // phones: Twitch needs 400×300 minimum, so the screen becomes a 16:9 poster card
    w = Math.min(innerWidth - 2 * g, 460);
    h = (w * 9) / 16;
    x = (innerWidth - w) / 2;
    y = Math.max(150, innerHeight * 0.42 - h / 2);
  }
  Object.assign(scr.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  // heading above the screen, the action bar below it (on the desk), never over the player
  const hh = head.offsetHeight;
  Object.assign(head.style, {
    left: (small ? g : x) + 'px',
    top: Math.max(84, y - hh - 18) + 'px',
    right: small ? g + 'px' : 'auto',
  });
  const barTop = small ? y + h + 24 : Math.min(y + h + 24 * fr.s, innerHeight - liveBar.offsetHeight - 16);
  Object.assign(liveBar.style, { left: (small ? g : x) + 'px', top: barTop + 'px', right: small ? g + 'px' : 'auto' });
  return small;
}

const playerSrc = (channel: string): string =>
  `https://player.twitch.tv/?channel=${channel}&parent=${encodeURIComponent(location.hostname)}&muted=true&autoplay=true`;

function frame(channel: string): HTMLIFrameElement {
  const f = document.createElement('iframe');
  f.src = playerSrc(channel);
  f.allow = 'autoplay; fullscreen';
  f.allowFullscreen = true;
  f.title = `${channel} on Twitch`;
  return f;
}

let twitchJs: Promise<void> | null = null; // Twitch's interactive player script, only loaded after a "Load" click
const loadTwitchJs = (): Promise<void> =>
  twitchJs ||
  (twitchJs = new Promise<void>((ok, no) => {
    if (window.Twitch && window.Twitch.Player) return ok();
    const s = document.createElement('script');
    s.src = TWITCH_JS;
    s.onload = () => ok();
    s.onerror = () => no(new Error('Twitch embed script failed to load'));
    document.head.append(s);
  }));

/** In-world poster: the command-room still (or the last broadcast's thumbnail), plus "Load" when the state is unknown. */
function mountPoster(channel: string, withLoad: boolean): void {
  const box = el('div', 'poster');
  const img = el('img');
  img.src = posterSrc(liveState(channel), lastVodThumb(channel));
  img.alt = '';
  img.decoding = 'async';
  box.append(img);
  if (withLoad) {
    const b = el('button', 'load', T().liveLoad);
    b.type = 'button';
    b.addEventListener('click', () => {
      requested.add(channel);
      playerKey = '';
      mountPlayer(false);
      screen().querySelector<HTMLElement>('iframe, .tw-host')?.focus();
    });
    box.append(b);
  }
  screen().replaceChildren(box);
}

/**
 * Player for a channel whose state is unknown, loaded on request. Twitch's interactive embed reports ONLINE/OFFLINE:
 * the poster stays over it (as "Checking the channel…") until it does, so its offline card never shows. Offline swaps to
 * the manual fallback VOD if one is set, else back to the poster with the state now known.
 */
function mountCheckingPlayer(channel: string, key: string): void {
  const host = el('div', 'tw-host');
  host.tabIndex = -1;
  const cover = el('div', 'poster checking');
  const img = el('img');
  img.src = posterSrc('unknown', lastVodThumb(channel));
  img.alt = '';
  cover.append(img, el('p', '', T().liveChecking));
  cover.setAttribute('role', 'status');
  screen().replaceChildren(host, cover);
  const reveal = () => cover.remove();
  loadTwitchJs()
    .then(() => {
      const tw = window.Twitch;
      if (playerKey !== key || !tw) return;
      const pl = new tw.Player(host, {
        channel,
        parent: [location.hostname],
        width: '100%',
        height: '100%',
        muted: true,
        autoplay: true,
      });
      const timer = setTimeout(reveal, CHECK_TIMEOUT_MS);
      pl.addEventListener(tw.Player.ONLINE, () => {
        clearTimeout(timer);
        if (playerKey !== key) return;
        playerKey = `player:${channel}:live`; // the key the live state maps to, so this player stays (no remount)
        markSeen(channel, true);
        reveal();
      });
      pl.addEventListener(tw.Player.OFFLINE, () => {
        clearTimeout(timer);
        if (playerKey !== key) return;
        const fb = fallbackVodFor(channel);
        if (!fb) return markSeen(channel, false); // state → offline: the key changes and the poster comes back
        pl.setVideo('v' + fb, 0);
        setNowVod({ title: '', date: '' });
        renderLive();
        reveal();
      });
    })
    .catch(() => {
      // the interactive script is blocked: fall back to the plain player the visitor asked for
      if (playerKey === key) screen().replaceChildren(frame(channel));
    });
}

/** Puts the right thing on the in-film screen. Called every frame in the live range; does nothing until it changes. */
export function mountPlayer(small: boolean): void {
  const layer = $('#live');
  if (layer.style.visibility !== 'visible' || Number(layer.style.opacity) < 0.5) return; // never mount while hidden
  const channel = currentChannel(),
    state = liveState(channel),
    mode = screenMode(state, small, requested.has(channel));
  const key = `${mode}:${channel}:${state}`;
  if (key === playerKey) return;
  playerKey = key;
  setNowVod(null);
  if (mode === 'player' && state === 'live') screen().replaceChildren(frame(channel));
  else if (mode === 'player') mountCheckingPlayer(channel, key);
  else mountPoster(channel, mode === 'poster-load');
  renderLive();
}
