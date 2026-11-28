// Browser glue for #tournaments: fetch /api/tournaments, validate, render with textContent only (builders in
// tournaments-dom.ts), times in the visitor's zone. SSR markup is the loading state. Past events go to the arc
// carousel (tournaments-carousel.ts), which keeps the active event across refreshes. A refresh that yields the same
// view renders nothing; one that changes it puts focus back on the same link (by href or data-key) when the reader
// was inside a slot.
import { parseTournamentsResult } from '../lib/tournaments-parse';
import { timedSignal } from '../lib/timed-signal';
import { buildView, loadingView } from '../lib/tournaments-view';
import type { TournamentsView, ViewState } from '../lib/tournaments-view';
import { mountCarousel, type CarouselHandle } from './tournaments-carousel';
import { featuredCard, seriesIndex } from './tournaments-dom';

const REFRESH_MS = 60_000;
const FETCH_TIMEOUT_MS = 8000;
const SLOTS = ['[data-t-featured]', '[data-t-series]', '[data-d-actions]'] as const;
/** Heading that takes focus after Retry, per resulting state. */
const STATE_HEADING: Readonly<Record<ViewState, string | null>> = {
  loading: null,
  error: '[data-t-error] .tour-state-title',
  empty: '[data-t-empty] .tour-state-title',
  ok: '[data-t-featured] .tfeat-name',
  partial: '[data-t-featured] .tfeat-name',
};

function fill(parent: Element | null, children: HTMLElement[]): void {
  parent?.replaceChildren(...children);
}

export function render(root: HTMLElement, view: TournamentsView, carousel: CarouselHandle | null = null): void {
  const q = (s: string): HTMLElement | null => root.querySelector<HTMLElement>(s);
  root.setAttribute('data-state', view.state);
  root.setAttribute('aria-busy', view.state === 'loading' ? 'true' : 'false');
  fill(q('[data-t-featured]'), view.featured ? [featuredCard(view.featured)] : []);
  fill(q('[data-t-series]'), view.groups.length ? [seriesIndex(view.groups, view.activeSeries, view.featured)] : []);
  const pastWrap = q('[data-t-past-wrap]');
  const showPast = view.past.length > 0 && view.state !== 'error' && view.state !== 'loading';
  // Unhide first so the carousel can measure its cards; it keeps the active event across refreshes.
  if (pastWrap) pastWrap.hidden = !showPast;
  carousel?.update(showPast ? view.past : []);
  const status = q('[data-t-status]');
  if (status && status.textContent !== view.announce) status.textContent = view.announce;
  root.dispatchEvent(new CustomEvent('tournaments:render'));
}

/** Pure: a stable signature of everything the view renders; equal signatures render identical markup. */
export const viewSignature = (view: TournamentsView): string => JSON.stringify(view);

/** Pure: paints a view only when its signature differs from the last painted one. Returns whether it painted. */
export function createApplier(paint: (view: TournamentsView) => void): (view: TournamentsView) => boolean {
  let last: string | null = null;
  return (view) => {
    const sig = viewSignature(view);
    if (sig === last) return false;
    last = sig;
    paint(view);
    return true;
  };
}

interface FocusKey {
  slot: string;
  href: string | null;
  key: string | null;
}

function focusKeyOf(root: HTMLElement): FocusKey | null {
  const active = root.ownerDocument.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return null;
  const slot = SLOTS.find((s) => active.closest(s) && !active.matches(s));
  if (!slot) return null;
  return { slot, href: active.getAttribute('href'), key: active.getAttribute('data-key') };
}

function restoreFocus(root: HTMLElement, k: FocusKey): void {
  const candidates = root.querySelector(k.slot)?.querySelectorAll<HTMLElement>('[href], [data-key]') ?? [];
  const match = Array.from(candidates).find(
    (el) => (k.href !== null && el.getAttribute('href') === k.href) || (k.key !== null && el.getAttribute('data-key') === k.key),
  );
  match?.focus({ preventScroll: true });
}

/** Render, keeping focus on the same link when the focused node was replaced. */
function renderKeepingFocus(root: HTMLElement, view: TournamentsView, carousel: CarouselHandle | null): void {
  const key = focusKeyOf(root);
  render(root, view, carousel);
  const active = root.ownerDocument.activeElement;
  if (key && (!active || active === root.ownerDocument.body || !active.isConnected)) restoreFocus(root, key);
}

async function load(): Promise<TournamentsView> {
  const timed = timedSignal(FETCH_TIMEOUT_MS);
  try {
    const r = await fetch('/api/tournaments', { signal: timed.signal });
    return r.ok ? buildView(parseTournamentsResult(await r.json())) : buildView(null);
  } catch {
    return buildView(null);
  } finally {
    timed.dispose();
  }
}

function focusStateHeading(root: HTMLElement): void {
  const state = (root.getAttribute('data-state') ?? 'loading') as ViewState;
  const sel = STATE_HEADING[state] ?? null;
  const heading = sel ? root.querySelector<HTMLElement>(sel) : null;
  if (!heading) return;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

function init(): void {
  const root = document.querySelector<HTMLElement>('[data-tournaments]');
  if (!root) return;
  const region = root.querySelector<HTMLElement>('[data-t-carousel]');
  const carousel = region ? mountCarousel(region) : null;
  const apply = createApplier((view) => renderKeepingFocus(root, view, carousel));
  let inflight = false;
  const refresh = async (): Promise<void> => {
    if (inflight) return;
    inflight = true;
    try {
      apply(await load());
    } finally {
      inflight = false;
    }
  };
  apply(loadingView());
  root.querySelector('[data-t-retry]')?.addEventListener('click', () => {
    apply(loadingView());
    void refresh().then(() => focusStateHeading(root));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void refresh();
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void refresh();
  }, REFRESH_MS);
  void refresh();
}

if (typeof document !== 'undefined') init();
