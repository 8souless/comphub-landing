/**
 * The desk monitor: maps the overlay onto the glass, then shows The Last Safe's latest broadcast from /api/vods as a
 * mini player card (thumbnail, play mark, "Latest broadcast", date, duration). The whole screen is the link to the
 * VOD on Twitch. Fetches once, when the section nears the viewport. States: loading (screen static), vod, play (while
 * on screen, unless the data saver is on: the broadcast replays on the monitor from Twitch's own storyboard frames, silent; the
 * Twitch embed is not used because TLS broadcasts are age-gated there for visitors who are not signed in), fallback
 * (TLS mark + "Past broadcasts on Twitch"). DOM is built with textContent and validated attributes only; the raw
 * VOD title is never shown (it can name teams or winners).
 */
import { DESK_COPY, PAST_BROADCASTS_URL } from '../content/desk-monitor';
import { safeStoryboard, stripFrames } from '../lib/storyboard';
import { parseTournamentVod } from '../lib/tournaments-parse';
import { bindDeskScreen } from '../motion/desk-screen';

export const VODS_ENDPOINT = '/api/vods';
export const FETCH_TIMEOUT_MS = 8000;
export const TLS_MARK_SRC = '/media/brand/tls-mark.svg';
const MAX_DATE_MS = Date.UTC(2100, 0, 1);
const MIN_DATE_MS = Date.UTC(2015, 0, 1);

export interface DeskVod {
  url: string;
  thumbnail: string | null;
  /** Broadcast start, epoch ms. */
  createdAt: number;
  durationSec: number;
  /** Storyboard strip of the broadcast (src/lib/storyboard.ts), or null. */
  preview: string | null;
}

/** `play`: the monitor replays the broadcast (its storyboard strip, frame by frame) over the card. */
export type ScreenView =
  | { state: 'loading' }
  | { state: 'vod'; vod: DeskVod }
  | { state: 'play'; vod: DeskVod & { preview: string } }
  | { state: 'fallback' };

/** Replay unless the data saver is on. Reduced motion still replays (it is the broadcast itself, frame cuts with no
 * movement; desk.css slows the cuts), and it only runs while the section is on screen. */
export function canAutoplay(win: { navigator?: unknown } = globalThis): boolean {
  const nav = win.navigator as { connection?: { saveData?: boolean } } | undefined;
  return nav?.connection?.saveData !== true;
}

const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function parseVod(v: unknown): DeskVod | null {
  const base = parseTournamentVod(v);
  if (!base || !isRec(v) || typeof v.createdAt !== 'string') return null;
  const createdAt = Date.parse(v.createdAt);
  if (!Number.isFinite(createdAt) || createdAt < MIN_DATE_MS || createdAt > MAX_DATE_MS) return null;
  const preview = safeStoryboard(v.preview);
  return { url: base.url, thumbnail: base.thumbnail, createdAt, durationSec: base.durationSec, preview };
}

/** Pure: the most recent valid VOD of an /api/vods envelope, or null (bad shape, failure status, empty). */
export function parseLatestVod(body: unknown): DeskVod | null {
  if (!isRec(body) || body.status !== 'ok' || !Array.isArray(body.vods)) return null;
  let latest: DeskVod | null = null;
  for (const raw of body.vods) {
    const vod = parseVod(raw);
    if (vod && (!latest || vod.createdAt > latest.createdAt)) latest = vod;
  }
  return latest;
}

/** Pure: "26 Nov 2026" (en-GB, viewer's time zone unless one is given). */
export function formatVodDate(ms: number, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(ms);
}

/** Pure: "3h 12m", "48m", "1m" (at least one minute). */
export function formatDuration(sec: number): string {
  const total = Math.max(1, Math.round(sec / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

/** Pure: the screen link's accessible name for a VOD. Starts with the visible text (WCAG 2.5.3 label in name). */
export function vodLinkLabel(vod: DeskVod, timeZone?: string): string {
  const when = formatVodDate(vod.createdAt, timeZone);
  return `${DESK_COPY.screen.latest}, ${when}, ${formatDuration(vod.durationSec)}: watch on Twitch (opens in a new tab)`;
}

/** Minimal DOM surface used by the renderer (real elements or test fakes). */
export interface El {
  className: string;
  textContent: string | null;
  setAttribute(name: string, value: string): void;
  append(...nodes: El[]): void;
  replaceChildren(...nodes: El[]): void;
}
export interface Doc {
  createElement(tag: string): El;
}
export interface ScreenParts {
  screen: El;
  link: El;
  body: El;
  /** Holds the broadcast replay in the `play` state (inert: the screen link stays the one control). */
  player?: El;
}

function el(doc: Doc, tag: string, className: string, text?: string): El {
  const node = doc.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function img(doc: Doc, className: string, src: string, alt: string): El {
  const node = el(doc, 'img', className);
  node.setAttribute('src', src);
  node.setAttribute('alt', alt);
  node.setAttribute('decoding', 'async');
  return node;
}

function playMark(doc: Doc): El {
  const play = el(doc, 'span', 'desk-vod-play');
  play.setAttribute('aria-hidden', 'true');
  return play;
}

function vodNodes(doc: Doc, vod: DeskVod, timeZone?: string): El[] {
  const art = vod.thumbnail
    ? img(doc, 'desk-vod-thumb', vod.thumbnail, DESK_COPY.screen.thumbAlt)
    : img(doc, 'desk-vod-thumb desk-vod-thumb--mark', TLS_MARK_SRC, DESK_COPY.screen.thumbAlt);
  if (vod.thumbnail) art.setAttribute('referrerpolicy', 'no-referrer');
  const bar = el(doc, 'span', 'desk-vod-bar');
  const meta = el(doc, 'span', 'desk-vod-meta');
  meta.append(
    el(doc, 'span', 'desk-vod-date', formatVodDate(vod.createdAt, timeZone)),
    el(doc, 'span', 'desk-vod-dur', formatDuration(vod.durationSec)),
  );
  bar.append(el(doc, 'span', 'desk-vod-label', DESK_COPY.screen.latest), meta);
  return [art, playMark(doc), bar];
}

function fallbackNodes(doc: Doc): El[] {
  return [
    img(doc, 'desk-fallback-mark', TLS_MARK_SRC, ''),
    el(doc, 'span', 'desk-fallback-text', DESK_COPY.screen.past),
  ];
}

function loadingNodes(doc: Doc): El[] {
  const noise = el(doc, 'span', 'desk-static');
  noise.setAttribute('aria-hidden', 'true');
  return [noise, el(doc, 'span', 'sr-only', DESK_COPY.screen.loading)];
}

/** The replay: the storyboard strip in a clipping box; CSS steps it frame by frame (desk.css). */
function replayNodes(doc: Doc, preview: string): El[] {
  const box = el(doc, 'span', 'desk-replay');
  box.setAttribute('aria-hidden', 'true');
  const strip = img(doc, 'desk-replay-strip', preview, '');
  strip.setAttribute('referrerpolicy', 'no-referrer');
  strip.setAttribute('data-desk-strip', '');
  box.append(strip);
  return [box];
}

/** Render one screen state into the overlay (link href/label follow the state). */
export function renderScreen(doc: Doc, parts: ScreenParts, view: ScreenView, timeZone?: string): void {
  parts.screen.setAttribute('data-state', view.state);
  if (view.state === 'vod' || view.state === 'play') {
    parts.link.setAttribute('href', view.vod.url);
    parts.link.setAttribute('aria-label', vodLinkLabel(view.vod, timeZone));
    parts.body.replaceChildren(...vodNodes(doc, view.vod, timeZone));
    parts.player?.replaceChildren(...(view.state === 'play' ? replayNodes(doc, view.vod.preview) : []));
    return;
  }
  parts.player?.replaceChildren();
  parts.link.setAttribute('href', PAST_BROADCASTS_URL);
  parts.link.setAttribute('aria-label', DESK_COPY.screen.pastLabel);
  parts.body.replaceChildren(...(view.state === 'loading' ? loadingNodes(doc) : fallbackNodes(doc)));
}

/** Fetch and validate the latest VOD; never throws (null on any failure). */
export async function loadLatestVod(
  fetchFn: typeof fetch = fetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<DeskVod | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetchFn(VODS_ENDPOINT, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    if (!r.ok) return null;
    return parseLatestVod(await r.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Real DOM nodes satisfy El structurally except for append's wider parameter type; this is the one cast. */
const asEl = (node: HTMLElement): El => node as unknown as El;
const DOM_DOC: Doc = { createElement: (tag) => asEl(document.createElement(tag)) };

function findParts(root: HTMLElement): (ScreenParts & { screenEl: HTMLElement }) | null {
  const screen = root.querySelector<HTMLElement>('[data-desk-screen]');
  const link = root.querySelector<HTMLElement>('[data-desk-screen-link]');
  const body = root.querySelector<HTMLElement>('[data-desk-screen-body]');
  const player = root.querySelector<HTMLElement>('[data-desk-player]');
  if (!screen || !link || !body) return null;
  const base = { screen: asEl(screen), link: asEl(link), body: asEl(body), screenEl: screen };
  return player ? { ...base, player: asEl(player) } : base;
}

/** Visibility share of the section at which the monitor starts the replay (and below which it stops). */
export const PLAY_THRESHOLD = 0.25;

/**
 * Replay the broadcast on the monitor while the section is on screen; back to the still card when it leaves, so
 * nothing animates off screen. Returns the disconnect.
 */
function watchPlayback(root: HTMLElement, show: (playing: boolean) => void): () => void {
  let playing = false;
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((e) => e.isIntersecting && (e.intersectionRatio ?? 1) >= PLAY_THRESHOLD);
      if (visible === playing) return;
      playing = visible;
      show(visible);
    },
    { threshold: [0, PLAY_THRESHOLD] },
  );
  io.observe(root);
  return () => io.disconnect();
}

/**
 * Boot: map the overlay, show loading, fetch once near the viewport, render, tell the chibi (`desk:vod`).
 * Returns a cleanup: stops the glass mapping and the viewport watch; a fetch already running renders nothing.
 */
/** Count the strip's frames once it loads (Twitch may change it) and hand the count to CSS (--strip-frames). */
function fitStrip(root: HTMLElement): void {
  const strip = root.querySelector<HTMLImageElement>('[data-desk-strip]');
  const box = strip?.parentElement;
  if (!strip || !box) return;
  const apply = (): void => box.style.setProperty('--strip-frames', String(stripFrames(strip.naturalWidth, strip.naturalHeight)));
  if (strip.complete && strip.naturalWidth > 0) apply();
  else strip.addEventListener('load', apply, { once: true });
}

export function initDeskVod(root: HTMLElement, fetchFn: typeof fetch = fetch, autoplay: boolean = canAutoplay()): () => void {
  const parts = findParts(root);
  if (!parts) return () => undefined;
  const scene = root.querySelector<HTMLElement>('[data-desk-scene]');
  const unbindScreen = scene ? bindDeskScreen(scene, parts.screenEl) : () => undefined;
  renderScreen(DOM_DOC, parts, { state: 'loading' });
  let disposed = false;
  let stopPlayback: () => void = () => undefined;
  const run = async (): Promise<void> => {
    const vod = await loadLatestVod(fetchFn);
    if (disposed) return;
    renderScreen(DOM_DOC, parts, vod ? { state: 'vod', vod } : { state: 'fallback' });
    root.dispatchEvent(new CustomEvent('desk:vod', { detail: { state: vod ? 'vod' : 'fallback' } }));
    const preview = vod && autoplay && parts.player ? vod.preview : null;
    if (vod && preview) {
      const playable = { ...vod, preview };
      stopPlayback = watchPlayback(root, (playing) => {
        renderScreen(DOM_DOC, parts, playing ? { state: 'play', vod: playable } : { state: 'vod', vod });
        if (playing) fitStrip(root);
      });
    }
  };
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      void run();
    },
    { rootMargin: '300px 0px' },
  );
  io.observe(root);
  return () => {
    disposed = true;
    io.disconnect();
    stopPlayback();
    unbindScreen();
  };
}

if (typeof document !== 'undefined') {
  const root = document.querySelector<HTMLElement>('[data-desk]');
  if (root) initDeskVod(root);
}
