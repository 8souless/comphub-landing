import type { Effect } from './types';
import { handoffTransform, islandState, markTransformCss, type Box } from './math';

/** How long the island's first-open intro (edge draw + wordmark) runs before the links take over (nav.css). */
export const ISLAND_INTRO_MS = 1700;

/**
 * Logo handoff: the CH mark is ONE element ([data-mark]) that lives in the nav slot ([data-mark-slot]). Over the
 * hero run (same ScrollTrigger range as hero-scrub) it is drawn from the hero anchor ([data-mark-anchor], large,
 * top-left of the composition) back into the slot, landing exactly there. Because it never leaves the nav, it rides
 * the nav when that hides or shows, and the slot never shows a second copy. Geometry is re-measured on every
 * ScrollTrigger refresh (resize, orientation). Without this effect (no JS, reduced motion) the mark rests in the slot.
 * The same progress drives the nav's dynamic island (data-island on header.nav): closed while the mark is large over
 * the hero, open as it lands (nav.css draws both states).
 */
export interface HandoffGeometry {
  from: Box;
  to: Box;
  base: Box;
}

const toBox = (r: { left: number; top: number; width: number; height: number }): Box => ({
  left: r.left,
  top: r.top,
  width: r.width,
  height: r.height,
});

/** How far the nav pill is currently translated (hide/show), so the slot is measured at its resting place. */
function navShiftY(slot: HTMLElement): number {
  const pill = slot.closest<HTMLElement>('.nav-pill');
  const header = pill?.offsetParent as HTMLElement | null | undefined;
  if (!pill || !header) return 0;
  return pill.getBoundingClientRect().top - (header.getBoundingClientRect().top + pill.offsetTop);
}

/** Measure hero anchor (as seen while the hero is pinned at the top) and the slot at rest. */
export function measureHandoff(mark: HTMLElement, slot: HTMLElement, anchor: HTMLElement, pin: HTMLElement): HandoffGeometry {
  const slotRect = slot.getBoundingClientRect();
  const to = { ...toBox(slotRect), top: slotRect.top - navShiftY(slot) };
  const a = anchor.getBoundingClientRect();
  const from = { ...toBox(a), top: a.top - pin.getBoundingClientRect().top };
  const base = { left: to.left, top: to.top, width: mark.offsetWidth, height: mark.offsetHeight };
  return { from, to, base };
}

export const logoHandoff: Effect = (root, { ScrollTrigger }) => {
  const mark = root.querySelector<HTMLElement>('[data-mark]');
  const slot = root.querySelector<HTMLElement>('[data-mark-slot]');
  const hero = root.querySelector<HTMLElement>('[data-hero]');
  const anchor = hero?.querySelector<HTMLElement>('[data-mark-anchor]');
  const pin = hero?.querySelector<HTMLElement>('.hero-pin');
  if (!mark || !slot || !hero || !anchor || !pin) return undefined;
  const nav = slot.closest<HTMLElement>('.nav');
  let geo = measureHandoff(mark, slot, anchor, pin);
  // The first time the island opens in a visit it draws its edge and writes "CompHub" before the links (nav.css).
  let island: 'open' | 'closed' | null = null;
  let introTimer: ReturnType<typeof setTimeout> | undefined;
  const intro = (): void => {
    nav?.classList?.add('is-intro');
    introTimer = setTimeout(() => nav?.classList?.remove('is-intro'), ISLAND_INTRO_MS);
  };
  const apply = (progress: number): void => {
    mark.style.transform = markTransformCss(handoffTransform(geo.from, geo.to, progress, geo.base));
    const next = islandState(progress);
    if (island === 'closed' && next === 'open' && introTimer === undefined) intro();
    island = next;
    nav?.setAttribute('data-island', next);
  };
  const st = ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom bottom',
    onRefresh: (self) => {
      geo = measureHandoff(mark, slot, anchor, pin);
      apply(self.progress);
    },
    onUpdate: (self) => apply(self.progress),
  });
  apply(st.progress);
  mark.setAttribute('data-ready', '');
  return () => {
    st.kill();
    mark.style.transform = '';
    mark.removeAttribute('data-ready');
    nav?.removeAttribute('data-island');
    clearTimeout(introTimer);
    nav?.classList?.remove('is-intro');
  };
};
