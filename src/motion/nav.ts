/**
 * Floating nav behaviour: keyboard-accessible mobile menu (disclosure pattern), the sliding highlight pill behind the
 * links, and hide-on-scroll-down / show-on-scroll-up. The nav never hides at the top, during the hero run (the CH mark
 * is travelling into it), while the mobile sheet is open, or while focus is inside it.
 */
export interface NavDeps {
  doc: Document;
  win?: Window;
  MutationObserverCtor?: typeof MutationObserver;
  ResizeObserverCtor?: typeof ResizeObserver;
}

export interface Nav {
  destroy(): void;
}

/** Scroll distance (px) in one direction before the nav changes state; filters Lenis micro-steps and jitter. */
export const HIDE_DELTA_PX = 8;
/** At or above this scroll position the nav always shows. */
export const TOP_PX = 8;

export interface HideState {
  hidden: boolean;
  /** Scroll position where the current direction run started. */
  anchorY: number;
}

export interface HideInput {
  y: number;
  /** Scroll position where the hero run ends (the mark has landed); the nav stays put before it. */
  heroEnd: number;
  /** Sheet open or focus inside: never hide. */
  pinned: boolean;
}

/** Pure: next hide state from the previous one and the current scroll position. */
export function nextHideState(prev: HideState, { y, heroEnd, pinned }: HideInput): HideState {
  if (pinned || y <= TOP_PX || y <= heroEnd) return { hidden: false, anchorY: y };
  const delta = y - prev.anchorY;
  if (delta > HIDE_DELTA_PX) return { hidden: true, anchorY: y };
  if (delta < -HIDE_DELTA_PX) return { hidden: false, anchorY: y };
  // Moving the way the state already points (down while hidden, up while shown): the run's anchor follows.
  // Moving against it: keep the anchor so small steps add up to the threshold.
  const followsState = prev.hidden ? delta > 0 : delta < 0;
  return { hidden: prev.hidden, anchorY: followsState ? y : prev.anchorY };
}

function bindMenu(doc: Document): () => void {
  const header = doc.querySelector<HTMLElement>('.nav');
  const button = doc.querySelector<HTMLButtonElement>('.nav-menu');
  if (!header || !button) return () => undefined;
  const isOpen = (): boolean => header.classList.contains('nav-open');
  const setOpen = (open: boolean): void => {
    header.classList.toggle('nav-open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  const onToggle = (): void => setOpen(!isOpen());
  const onHeaderClick = (e: Event): void => {
    const t = e.target as Element | null;
    if (isOpen() && t?.closest?.('.nav-primary a')) setOpen(false);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    button.focus();
  };
  const onFocusOut = (e: FocusEvent): void => {
    const next = e.relatedTarget as Node | null;
    if (isOpen() && next && !header.contains(next)) setOpen(false);
  };
  button.addEventListener('click', onToggle);
  header.addEventListener('click', onHeaderClick);
  header.addEventListener('keydown', onKey);
  header.addEventListener('focusout', onFocusOut);
  return () => {
    button.removeEventListener('click', onToggle);
    header.removeEventListener('click', onHeaderClick);
    header.removeEventListener('keydown', onKey);
    header.removeEventListener('focusout', onFocusOut);
  };
}

/** Pure: the highlight geometry for a link (its box inside the links container), or null to hide. */
export function glideFor(link: { offsetLeft: number; offsetWidth: number } | null): { x: number; width: number } | null {
  if (!link || link.offsetWidth <= 0) return null;
  return { x: link.offsetLeft, width: link.offsetWidth };
}

function placeGlide(glide: HTMLElement, link: HTMLElement | null): void {
  const box = glideFor(link);
  const wasOn = glide.classList.contains('is-on');
  glide.classList.toggle('is-on', box !== null);
  if (!box) return;
  if (!wasOn) glide.style.transition = 'none';
  glide.style.width = `${box.width}px`;
  glide.style.transform = `translateX(${box.x}px)`;
  if (!wasOn) {
    void glide.offsetWidth; // commit the jump before transitions resume
    glide.style.transition = '';
  }
}

/**
 * Link boxes move when the list resizes (breakpoint, zoom) or the webfonts land (wider glyphs): re-settle the pill
 * then. Returns the disconnect.
 */
function resettleOnLayout(deps: NavDeps, list: HTMLElement, settle: () => void): () => void {
  const RO = deps.ResizeObserverCtor ?? globalThis.ResizeObserver;
  const ro = RO ? new RO(() => settle()) : null;
  ro?.observe(list);
  let live = true;
  void deps.doc.fonts?.ready?.then(() => {
    if (live) settle();
  });
  return () => {
    live = false;
    ro?.disconnect();
  };
}

function bindGlide(deps: NavDeps): () => void {
  const { doc } = deps;
  const glide = doc.querySelector<HTMLElement>('[data-nav-glide]');
  const list = doc.querySelector<HTMLElement>('.nav-links');
  if (!glide || !list) return () => undefined;
  const current = (): HTMLElement | null => list.querySelector<HTMLElement>('a[aria-current="true"]');
  const linkOf = (e: Event): HTMLElement | null => (e.target as Element | null)?.closest?.<HTMLElement>('a') ?? null;
  const follow = (e: Event): void => placeGlide(glide, linkOf(e) ?? current());
  const settle = (): void => placeGlide(glide, list.contains(doc.activeElement) ? (doc.activeElement as HTMLElement) : current());
  list.addEventListener('pointerover', follow);
  list.addEventListener('focusin', follow);
  list.addEventListener('pointerleave', settle);
  list.addEventListener('focusout', settle);
  const MO = deps.MutationObserverCtor ?? globalThis.MutationObserver;
  const spy = MO ? new MO(() => settle()) : null;
  spy?.observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-current'] });
  const stopResettle = resettleOnLayout(deps, list, settle);
  return () => {
    stopResettle();
    spy?.disconnect();
    list.removeEventListener('pointerover', follow);
    list.removeEventListener('focusin', follow);
    list.removeEventListener('pointerleave', settle);
    list.removeEventListener('focusout', settle);
  };
}

function heroEndOf(doc: Document, win: Window): number {
  const hero = doc.querySelector<HTMLElement>('[data-hero]');
  return hero ? hero.offsetTop + hero.offsetHeight - win.innerHeight : 0;
}

function bindAutoHide(deps: NavDeps): () => void {
  const { doc, win } = deps;
  const header = doc.querySelector<HTMLElement>('.nav');
  if (!header || !win) return () => undefined;
  let state: HideState = { hidden: false, anchorY: win.scrollY };
  let frame = 0;
  const pinned = (): boolean => header.classList.contains('nav-open') || header.contains(doc.activeElement);
  const update = (): void => {
    frame = 0;
    state = nextHideState(state, { y: win.scrollY, heroEnd: heroEndOf(doc, win), pinned: pinned() });
    header.classList.toggle('is-hidden', state.hidden);
  };
  const onScroll = (): void => {
    if (!frame) frame = win.requestAnimationFrame(update);
  };
  const reveal = (): void => update();
  win.addEventListener('scroll', onScroll, { passive: true });
  header.addEventListener('focusin', reveal);
  header.addEventListener('click', reveal);
  return () => {
    if (frame) win.cancelAnimationFrame(frame);
    win.removeEventListener('scroll', onScroll);
    header.removeEventListener('focusin', reveal);
    header.removeEventListener('click', reveal);
  };
}

export function initNav(deps: NavDeps): Nav {
  const disposers = [bindMenu(deps.doc), bindGlide(deps), bindAutoHide(deps)];
  return {
    destroy(): void {
      for (const d of disposers) d();
    },
  };
}
