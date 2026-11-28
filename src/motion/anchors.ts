/**
 * In-page anchors for the document-scroll page: `#id` links glide there through Lenis, the nav link of the section
 * in view gets `aria-current`, `html.is-scrolled` flips once the hero is mostly gone (the nav pill turns primary) and
 * `html.is-final` while the closing CTA shows its own primary.
 */
const BAND_MARGIN = '-45% 0px -45% 0px';
const THRESHOLDS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const SCROLLED_VIEWPORT_RATIO = 0.6;
const LINK_SELECTOR = '[data-spy] a[href^="#"]';

export interface AnchorDeps {
  doc: Document;
  win: Window;
  scrollTo(target: Element | number): Promise<void>;
  IntersectionObserverCtor?: typeof IntersectionObserver;
}

export interface Anchors {
  destroy(): void;
}

/** The id whose section fills most of the middle band, or null (hero or gaps). */
export function pickActive(visible: ReadonlyMap<string, number>, ids: readonly string[]): string | null {
  let best: string | null = null;
  let bestRatio = 0;
  for (const id of ids) {
    const ratio = visible.get(id) ?? 0;
    if (ratio > bestRatio) {
      best = id;
      bestRatio = ratio;
    }
  }
  return best;
}

export function isScrolled(scrollY: number, viewportHeight: number): boolean {
  return scrollY > viewportHeight * SCROLLED_VIEWPORT_RATIO;
}

function paint(links: readonly Element[], activeId: string | null): void {
  for (const link of links) {
    if (link.getAttribute('href') === activeId) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

function focusTarget(el: HTMLElement): void {
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** How far (px) a landed section may sit from its resting line before the glide corrects itself. */
const ANCHOR_SLOP_PX = 4;
const MAX_CORRECTIONS = 2;

/** Distance from the element's top to where an anchor should leave it (html scroll-padding-top). */
function landingError(deps: AnchorDeps, el: HTMLElement): number {
  if (typeof el.getBoundingClientRect !== 'function') return 0;
  const pad = Number.parseFloat(deps.win.getComputedStyle?.(deps.doc.documentElement).scrollPaddingTop ?? '') || 0;
  return el.getBoundingClientRect().top - pad;
}

/** Glide to `el`; if content above it changed height while the glide ran (data arriving, images decoding), the
 * landing is off: glide again, at most twice. Stops early at the bottom of the page (nothing more to scroll). */
async function glideTo(deps: AnchorDeps, el: HTMLElement): Promise<void> {
  await deps.scrollTo(el);
  for (let i = 0; i < MAX_CORRECTIONS; i += 1) {
    const before = deps.win.scrollY;
    if (Math.abs(landingError(deps, el)) <= ANCHOR_SLOP_PX) return;
    await deps.scrollTo(el);
    if (Math.abs(deps.win.scrollY - before) < 1) return;
  }
}

function onClick(deps: AnchorDeps, e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
  const href = link?.getAttribute('href');
  if (!href || href.length < 2) return;
  const el = deps.doc.querySelector<HTMLElement>(href);
  if (!el) return;
  e.preventDefault();
  deps.win.history.replaceState(null, '', href);
  void (href === '#top' ? deps.scrollTo(0) : glideTo(deps, el)).then(() => focusTarget(el));
}

export function initAnchors(deps: AnchorDeps): Anchors {
  const { doc, win } = deps;
  const root = doc.documentElement;
  const links = Array.from(doc.querySelectorAll(LINK_SELECTOR));
  const ids = links.map((l) => l.getAttribute('href') ?? '').filter((id) => id !== '#top');
  const visible = new Map<string, number>();
  const IO = deps.IntersectionObserverCtor ?? globalThis.IntersectionObserver;
  const observers: IntersectionObserver[] = [];
  if (IO) {
    const spy = new IO(
      (entries) => {
        for (const en of entries) {
          const id = `#${en.target.id}`;
          if (en.isIntersecting) visible.set(id, en.intersectionRatio);
          else visible.delete(id);
        }
        paint(links, pickActive(visible, ids));
      },
      { rootMargin: BAND_MARGIN, threshold: THRESHOLDS },
    );
    for (const id of new Set(ids)) {
      const section = doc.querySelector(id);
      if (section) spy.observe(section);
    }
    observers.push(spy);
    const cta = doc.querySelector('.final-cta');
    if (cta) {
      const final = new IO((entries) => {
        for (const en of entries) root.classList.toggle('is-final', en.isIntersecting);
      });
      final.observe(cta);
      observers.push(final);
    }
  }
  let frame = 0;
  const onScroll = (): void => {
    if (frame) return;
    frame = win.requestAnimationFrame(() => {
      frame = 0;
      root.classList.toggle('is-scrolled', isScrolled(win.scrollY, win.innerHeight));
    });
  };
  const click = (e: Event): void => onClick(deps, e as MouseEvent);
  doc.addEventListener('click', click);
  win.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  return {
    destroy(): void {
      observers.forEach((o) => o.disconnect());
      doc.removeEventListener('click', click);
      win.removeEventListener('scroll', onScroll);
      if (frame) win.cancelAnimationFrame(frame);
    },
  };
}
