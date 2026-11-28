// Browser module for card 3 (live stream, otherwise the latest broadcast).
// DOM hooks (markup written elsewhere): [data-live-open] button, [data-live] aria-live status region,
// <dialog id="live-dialog"> holding [data-live-embed] and [data-live-close]. The Twitch iframe exists only while open.
// Imports only the shared types module, never the server logic in lib/live.ts.
import { DEFAULT_CHANNEL, emptyLive } from '../lib/live-types';
import type { ChannelStatus, LastVod, LiveResponse } from '../lib/live-types';
import { timedSignal } from '../lib/timed-signal';
import { parseTournament } from '../lib/tournaments-parse';

export { emptyLive };

const REFRESH_MS = 60_000;
const FETCH_TIMEOUT_MS = 8000;
const PLAYER_HOST = 'player.twitch.tv';
const LOGIN_RE = /^[a-z0-9_]{1,25}$/;
const VOD_ID_RE = /^\d{1,20}$/;
const EMPTY_TEXT = 'Off air · The Last Safe on Twitch';
const IFRAME_ALLOW = 'autoplay; fullscreen; picture-in-picture';
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-presentation';

export type Playback =
  | { kind: 'live'; channel: string; title: string | null }
  | { kind: 'vod'; channel: string; videoId: string; title: string | null }
  | { kind: 'none'; channel: string };

/** Live channel first, then a live tournament stream, then the first channel with a last VOD, else none. */
export function pickPlayback(res: LiveResponse): Playback {
  const channels = Array.isArray(res?.channels) ? res.channels : [];
  const fallback = channels.find((c) => LOGIN_RE.test(c?.name ?? ''))?.name ?? DEFAULT_CHANNEL;
  const live = channels.find((c) => c?.live === true && LOGIN_RE.test(c.name ?? ''));
  if (live) return { kind: 'live', channel: live.name, title: live.title ?? null };
  const upcoming = Array.isArray(res?.tournaments?.upcoming) ? res.tournaments.upcoming : [];
  const event = upcoming.find((t) => t?.status === 'live' && LOGIN_RE.test(t.stream ?? ''));
  if (event?.stream) return { kind: 'live', channel: event.stream, title: event.name ?? null };
  const withVod = channels.find((c) => c?.lastVod && VOD_ID_RE.test(c.lastVod.id ?? ''));
  if (withVod?.lastVod)
    return { kind: 'vod', channel: withVod.name, videoId: withVod.lastVod.id, title: withVod.lastVod.title ?? null };
  return { kind: 'none', channel: fallback };
}

/** A failed fetch: empty and flagged degraded, so the card keeps its last good playback. */
export const degradedLive = (): LiveResponse => ({ ...emptyLive(), degraded: true });

/**
 * Pure: the playback after a refresh. A degraded response (fetch failed, or every upstream failed) that has nothing
 * playable keeps the previous playable one instead of flipping the card to Off air.
 */
export function nextPlayback(prev: Playback | null, res: LiveResponse): Playback {
  const next = pickPlayback(res);
  if (res?.degraded === true && next.kind === 'none' && prev && prev.kind !== 'none') return prev;
  return next;
}

/** Text for the aria-live region; never colour alone. */
export function statusText(p: Playback): string {
  if (p.kind === 'live') return p.title ? `Live now: ${p.title}` : 'Live now';
  if (p.kind === 'vod') return 'Off air · Latest broadcast on Twitch';
  return EMPTY_TEXT;
}

/** Twitch player URL for a playback, or null when nothing is playable or any part fails validation. */
export function embedUrl(p: Playback, hostname: string): string | null {
  if (p.kind === 'none' || !hostname || !/^[a-z0-9.-]+$/i.test(hostname)) return null;
  const parent = encodeURIComponent(hostname);
  if (p.kind === 'live') return LOGIN_RE.test(p.channel) ? `https://${PLAYER_HOST}/?channel=${p.channel}&parent=${parent}` : null;
  return VOD_ID_RE.test(p.videoId) ? `https://${PLAYER_HOST}/?video=v${p.videoId}&parent=${parent}` : null;
}

export const channelUrl = (channel: string): string =>
  `https://www.twitch.tv/${LOGIN_RE.test(channel) ? channel : DEFAULT_CHANNEL}`;

// ---- response validation (field by field, no casts) ------------------------------------
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strOrNull = (v: unknown, max = 200): string | null => (typeof v === 'string' && v ? v.slice(0, max) : null);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function parseVod(v: unknown): LastVod | null {
  if (!isRec(v) || typeof v.id !== 'string' || !VOD_ID_RE.test(v.id)) return null;
  return {
    id: v.id,
    title: strOrNull(v.title),
    date: strOrNull(v.date, 40),
    duration: numOrNull(v.duration),
    thumbnail: strOrNull(v.thumbnail, 500),
  };
}

function parseChannel(v: unknown): ChannelStatus | null {
  if (!isRec(v) || typeof v.name !== 'string' || !LOGIN_RE.test(v.name)) return null;
  return {
    name: v.name,
    live: typeof v.live === 'boolean' ? v.live : null,
    title: strOrNull(v.title),
    viewers: numOrNull(v.viewers),
    lastVod: parseVod(v.lastVod),
  };
}

const parseList = <T>(v: unknown, one: (x: unknown) => T | null): T[] =>
  (Array.isArray(v) ? v : []).map(one).filter((x): x is T => x !== null);

/** Validates an /api/live body field by field; null when it is not the expected shape. */
export function parseLive(data: unknown): LiveResponse | null {
  if (!isRec(data) || !Array.isArray(data.channels) || !isRec(data.tournaments)) return null;
  return {
    channels: parseList(data.channels, parseChannel),
    tournaments: {
      upcoming: parseList(data.tournaments.upcoming, parseTournament),
      past: parseList(data.tournaments.past, parseTournament),
    },
    updatedAt: strOrNull(data.updatedAt, 40) ?? new Date().toISOString(),
    degraded: data.degraded === true,
  };
}

/** Fetches /api/live; any failure, abort or wrong shape gives degradedLive(). One controller, no AbortSignal.any. */
export async function fetchLive(
  fetchFn: typeof fetch = fetch,
  signal?: AbortSignal,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<LiveResponse> {
  const timed = timedSignal(timeoutMs, signal);
  try {
    const r = await fetchFn('/api/live', { signal: timed.signal });
    if (!r.ok) return degradedLive();
    return parseLive(await r.json()) ?? degradedLive();
  } catch {
    return degradedLive();
  } finally {
    timed.dispose();
  }
}

// ---- DOM wiring (structural types so it can be driven without a browser) ------------------
interface Node_ {
  tagName?: string;
  textContent: string | null;
  setAttribute(name: string, value: string): void;
  addEventListener(type: string, fn: (e: { preventDefault(): void }) => void): void;
}
interface Embed extends Node_ {
  appendChild(child: unknown): unknown;
  replaceChildren(): void;
}
interface Dialog extends Node_ {
  showModal(): void;
  close(): void;
}
export interface LiveDeps {
  doc: {
    querySelector(sel: string): unknown;
    createElement(tag: string): { setAttribute(n: string, v: string): void };
    visibilityState: string;
    addEventListener(type: string, fn: () => void): void;
  };
  hostname: string;
  open(url: string, target: string, features: string): unknown;
  setInterval(fn: () => void, ms: number): unknown;
  fetchLive(signal?: AbortSignal): Promise<LiveResponse>;
}

interface Hooks {
  button: Node_;
  status: Node_;
  dialog: Dialog | null;
  embed: Embed | null;
  closeBtn: Node_ | null;
  /** Optional second card (the desk monitor) that mirrors the first one. */
  mirror: { button: Node_; status: Node_ } | null;
}

function findMirror(doc: LiveDeps['doc']): Hooks['mirror'] {
  const button = doc.querySelector('[data-desk-open]') as Node_ | null;
  const status = doc.querySelector('[data-desk-status]') as Node_ | null;
  return button && status ? { button, status } : null;
}

function findHooks(doc: LiveDeps['doc']): Hooks | null {
  const button = doc.querySelector('[data-live-open]') as Node_ | null;
  const status = doc.querySelector('[data-live]') as Node_ | null;
  if (!button || !status) return null;
  return {
    button,
    status,
    mirror: findMirror(doc),
    dialog: doc.querySelector('#live-dialog') as Dialog | null,
    embed: doc.querySelector('[data-live-embed]') as Embed | null,
    closeBtn: doc.querySelector('[data-live-close]') as Node_ | null,
  };
}

/** Status region + mode attribute; writes only on change so screen readers are not re-announced. */
function createStatusView(h: Hooks): (p: Playback) => void {
  let lastText: string | null = null;
  let lastMode: string | null = null;
  return (p) => {
    const text = statusText(p);
    const targets = h.mirror ? [h, h.mirror] : [h];
    if (text !== lastText) {
      for (const t of targets) t.status.textContent = text;
      lastText = text;
    }
    if (p.kind !== lastMode) {
      for (const t of targets) {
        t.status.setAttribute('data-mode', p.kind);
        t.button.setAttribute('data-mode', p.kind);
      }
      lastMode = p.kind;
    }
    if (p.kind === 'none' && h.button.tagName === 'A') {
      h.button.setAttribute('href', channelUrl(p.channel));
      h.button.setAttribute('target', '_blank');
      h.button.setAttribute('rel', 'noopener noreferrer');
    }
  };
}

function createPlayer(deps: LiveDeps, h: Hooks) {
  const clear = (): void => h.embed?.replaceChildren();
  const close = (): void => {
    clear();
    h.dialog?.close();
  };
  const open = (p: Playback): void => {
    const src = embedUrl(p, deps.hostname);
    if (!src || !h.dialog || !h.embed || new URL(src).host !== PLAYER_HOST) return;
    const frame = deps.doc.createElement('iframe');
    frame.setAttribute('src', src);
    frame.setAttribute('title', statusText(p));
    frame.setAttribute('allow', IFRAME_ALLOW);
    frame.setAttribute('sandbox', IFRAME_SANDBOX);
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    clear();
    h.embed.appendChild(frame);
    h.dialog.showModal();
  };
  return { open, close, clear };
}

/** One refresh at a time: timers skip while one is in flight; a forced call aborts it; stale results are dropped. */
function createRefresher(deps: LiveDeps, apply: (res: LiveResponse) => void) {
  let seq = 0;
  let inflight: { promise: Promise<void>; ctrl: AbortController } | null = null;
  return (force = false): Promise<void> => {
    if (inflight && !force) return inflight.promise;
    inflight?.ctrl.abort();
    const mine = ++seq;
    const ctrl = new AbortController();
    const promise = deps
      .fetchLive(ctrl.signal)
      .catch(() => degradedLive())
      .then((res) => {
        if (mine !== seq) return;
        inflight = null;
        apply(res);
      });
    inflight = { promise, ctrl };
    return promise;
  };
}

/** Wires card 3. Returns a forced-refresh function, or null when the markup is absent. */
export function initLive(deps: LiveDeps): ((force?: boolean) => Promise<void>) | null {
  const hooks = findHooks(deps.doc);
  if (!hooks) return null;
  const player = createPlayer(deps, hooks);
  const render = createStatusView(hooks);
  let playback: Playback = { kind: 'none', channel: DEFAULT_CHANNEL };
  const refresh = createRefresher(deps, (res) => {
    playback = nextPlayback(playback, res);
    render(playback);
  });

  const onOpen = (e: { preventDefault(): void }): void => {
    if (playback.kind === 'none') {
      if (hooks.button.tagName === 'A') return; // the anchor already links to Twitch
      e.preventDefault();
      deps.open(channelUrl(playback.channel), '_blank', 'noopener,noreferrer');
      return;
    }
    e.preventDefault();
    player.open(playback);
  };
  hooks.button.addEventListener('click', onOpen);
  hooks.mirror?.button.addEventListener('click', onOpen);
  hooks.closeBtn?.addEventListener('click', player.close);
  hooks.dialog?.addEventListener('close', player.clear);

  const refreshIfVisible = (): void => {
    if (deps.doc.visibilityState === 'visible') void refresh();
  };
  void refresh();
  deps.doc.addEventListener('visibilitychange', refreshIfVisible);
  deps.setInterval(refreshIfVisible, REFRESH_MS);
  return refresh;
}

if (typeof document !== 'undefined') {
  initLive({
    doc: document as unknown as LiveDeps['doc'],
    hostname: location.hostname,
    open: (u, t, f) => window.open(u, t, f),
    setInterval: (fn, ms) => window.setInterval(fn, ms),
    fetchLive: (signal) => fetchLive(fetch, signal),
  });
}
