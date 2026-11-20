// Live: Twitch player inside the film's laptop screen (or a link poster on phones). Nothing covers the player.
import { CONFIG, twitchUrl, vodUrl } from './config';
import { $, el } from './dom';
import { T } from './i18n';
import { currentChannel, getNowVod, playback, renderLive, setNowVod, type Playback } from './live';

interface TwitchPlayer {
  addEventListener(event: string, cb: () => void): void;
  setVideo(id: string, timestamp: number): void;
}
interface TwitchEmbed {
  Player: {
    new (host: HTMLElement, opts: Record<string, unknown>): TwitchPlayer;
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

const screen = (): HTMLElement => $('#screen');
let playerKey = ''; // what the screen currently holds, e.g. 'frame:c:thelastsafe' or 'poster:v:123'

/** Forces the phone poster to be rebuilt (e.g. after a language change re-labels it). */
export function resetPosterKey(): void {
  if (playerKey.startsWith('poster:')) playerKey = '';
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

/** Positions the screen, its "Open on Twitch" tab, the heading and the status bar. Returns true on small screens. */
export function placeScreen(): boolean {
  const scr = screen(),
    bezel = $('#bezel'),
    head = $('#liveHead'),
    liveBar = $('#liveBar');
  const fr = frameRect();
  let { x, y, w, h } = fr;
  const small = w < TWITCH_MIN_W || innerWidth < PHONE_MAX || x < 8;
  const g = Math.max(16, Math.min(56, innerWidth * 0.04));
  if (small) {
    // phones: Twitch needs 400×300 minimum, so show a link poster instead of the player
    w = Math.min(innerWidth - 2 * g, 460);
    h = (w * 9) / 16;
    x = (innerWidth - w) / 2;
    y = Math.max(150, innerHeight * 0.42 - h / 2);
  }
  Object.assign(scr.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  Object.assign(bezel.style, { left: x + w / 2 + 'px', top: y + h + (small ? 12 : 10 * fr.s) + 'px' });
  // heading above the screen, status + CTA bar below the laptop (on the desk), never over the player
  const hh = head.offsetHeight;
  Object.assign(head.style, {
    left: (small ? g : x) + 'px',
    top: Math.max(84, y - hh - 18) + 'px',
    right: small ? g + 'px' : 'auto',
  });
  const barTop = small ? y + h + 56 : Math.min(fr.oy + 650 * fr.s, innerHeight - liveBar.offsetHeight - 16);
  Object.assign(liveBar.style, { left: (small ? g : x) + 'px', top: barTop + 'px', right: small ? g + 'px' : 'auto' });
  return small;
}

const playerSrc = (p: Playback): string =>
  `https://player.twitch.tv/?${p.vod ? `video=v${p.vod}` : `channel=${p.channel}`}` +
  `&parent=${encodeURIComponent(location.hostname)}&muted=true&autoplay=true`;

function frame(p: Playback): HTMLIFrameElement {
  const f = document.createElement('iframe');
  f.src = playerSrc(p);
  f.allow = 'autoplay; fullscreen';
  f.allowFullscreen = true;
  f.title = `${p.channel} on Twitch`;
  return f;
}

let twitchJs: Promise<void> | null = null; // Twitch's interactive player script, only loaded for the manual fallbackVod case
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

function mountPoster(p: Playback): void {
  const a = el('a', 'poster', p.vod ? T().lastTitle : T().liveTitle);
  a.href = p.vod ? vodUrl(p.vod) : twitchUrl(p.channel);
  a.target = '_blank';
  a.rel = 'noopener';
  a.append(el('b', '', `twitch.tv/${p.channel} ↗`));
  screen().replaceChildren(a);
}

function mountDetectingPlayer(p: Playback, key: string, detect: string): void {
  const host = el('div', 'tw-host');
  screen().replaceChildren(host);
  loadTwitchJs()
    .then(() => {
      const tw = window.Twitch;
      if (playerKey !== key || !tw) return;
      const pl = new tw.Player(host, {
        channel: p.channel,
        parent: [location.hostname],
        width: '100%',
        height: '100%',
        muted: true,
        autoplay: true,
      });
      pl.addEventListener(tw.Player.OFFLINE, () => {
        if (playerKey !== key || getNowVod()) return;
        pl.setVideo('v' + detect, 0);
        setNowVod({ title: '', date: '' });
        renderLive();
      });
    })
    .catch(() => {
      if (playerKey === key) screen().replaceChildren(frame(p));
    });
}

/** Puts the right thing on the laptop: live channel, last broadcast, or (phones) a link poster. */
export function mountPlayer(small: boolean): void {
  const p = playback(currentChannel());
  const key = `${small ? 'poster' : 'frame'}:${p.vod ? 'v:' + p.vod : 'c:' + p.channel + (p.detect ? ':d' + p.detect : '')}`;
  if (key === playerKey) return;
  playerKey = key;
  setNowVod(p.vod ? { title: p.title, date: p.date } : null);
  if (small) mountPoster(p);
  else if (p.detect) mountDetectingPlayer(p, key, p.detect);
  else screen().replaceChildren(frame(p));
  renderLive();
}
