/**
 * Eased keyboard scrolling for the document-scroll page.
 * Native Space / PageDown / arrows jump instantly once Lenis owns the scroll position, so these
 * keys are routed through Lenis instead. Everything the page or the browser should keep
 * (modifiers, controls, dialogs, summaries, an upward key at the very top) is left alone.
 */

const PAGE_RATIO = 0.875;
const ARROW_PX = 80;
/** Repeated presses chain from the previous target while a glide is still in flight. */
const CHAIN_MS = 700;
const TOP_PX = 4;
const OWN_KEYS = '[role=button],[role=tab],[role=menuitem],[role=slider],[role=option],summary,select,[contenteditable]';

export interface SmoothKeysDeps {
  target: EventTarget;
  isActive(): boolean;
  scrollTo(target: number): Promise<void>;
  getScrollY(): number;
  getMaxScroll(): number;
  getViewportHeight(): number;
  now?: () => number;
}

interface KeyLike {
  key?: string;
  code?: string;
  shiftKey?: boolean;
}

/** Signed distance for a key, `'top'` / `'end'` for Home / End, or null for any other key. */
export function keyDelta(e: KeyLike, viewport: number): number | 'top' | 'end' | null {
  const { key, code, shiftKey } = e;
  const page = viewport * PAGE_RATIO;
  if (key === ' ' || code === 'Space') return shiftKey === true ? -page : page;
  if (key === 'PageDown') return page;
  if (key === 'PageUp') return -page;
  if (key === 'ArrowDown') return ARROW_PX;
  if (key === 'ArrowUp') return -ARROW_PX;
  if (key === 'Home') return 'top';
  if (key === 'End') return 'end';
  return null;
}

const FORM_FIELDS = 'input,textarea,select,dialog[open],[contenteditable]';

/** Leave modifier chords, already-handled events and text fields / open dialogs to the browser. */
export function shouldIgnore(e: Event): boolean {
  const k = e as unknown as { defaultPrevented?: boolean; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean };
  if (k.defaultPrevented === true || k.ctrlKey === true || k.metaKey === true || k.altKey === true) return true;
  const t = e.target as { closest?: (s: string) => unknown } | null;
  return typeof t?.closest === 'function' && t.closest(FORM_FIELDS) != null;
}

function ownsKeys(e: Event): boolean {
  const t = e.target as { closest?: (s: string) => unknown } | null;
  return typeof t?.closest === 'function' && t.closest(OWN_KEYS) != null;
}

export function createSmoothKeys(deps: SmoothKeysDeps): () => void {
  const now = deps.now ?? Date.now;
  let lastTarget = 0;
  let lastAt = Number.NEGATIVE_INFINITY;

  const onKey = (e: Event): void => {
    if (!deps.isActive() || shouldIgnore(e) || ownsKeys(e)) return;
    const delta = keyDelta(e as unknown as KeyLike, deps.getViewportHeight());
    if (delta === null) return;
    const max = deps.getMaxScroll();
    const at = now();
    const base = at - lastAt < CHAIN_MS ? lastTarget : deps.getScrollY();
    const raw = delta === 'top' ? 0 : delta === 'end' ? max : base + delta;
    const next = Math.min(max, Math.max(0, raw));
    // Nothing to do at the very top / bottom: let the browser keep its own behaviour.
    if (next <= TOP_PX && deps.getScrollY() <= TOP_PX) return;
    e.preventDefault();
    lastTarget = next;
    lastAt = at;
    void deps.scrollTo(next);
  };

  deps.target.addEventListener('keydown', onKey);
  return () => deps.target.removeEventListener('keydown', onKey);
}
