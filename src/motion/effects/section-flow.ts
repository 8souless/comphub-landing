import type { Effect } from './types';
import { FLOW } from './math';

/** Every tile below the hero (and the footer): each one gets `.is-in` once its top crosses FLOW.enterAt. */
const ACTS = '.act';
/** Each tile's content column: scrubbed with the wheel as the tile comes in and as it leaves. */
const INNER = ':scope > .act-inner';
/** Section plates (Plate.astro) inside their clipping frames; the desk scene has its own camera. */
const PLATES = '.act:not(#desk) img.plate[data-fx~="parallax"]';

export interface FlowOptions {
  /** true: movement (rise, hand-off lift, plate drift). false (reduced motion): the same rhythm as opacity only. */
  motion: boolean;
}

type Gsap = Parameters<Effect>[1]['gsap'];
type St = Parameters<Effect>[1]['ScrollTrigger'];

/** One-shot entrance: `.is-in` when the tile arrives (clamp: a short last tile still arrives at max scroll; a tile
 * already past the line on a refresh arrives at once). CSS plays the beats. */
function markArrivals(acts: HTMLElement[], ScrollTrigger: St): void {
  for (const act of acts) {
    const arrive = (): void => act.classList.add('is-in');
    ScrollTrigger.create({
      trigger: act,
      start: `clamp(${FLOW.enterAt})`,
      once: true,
      onEnter: arrive,
      onRefresh: (self) => {
        if (self.progress > 0) arrive();
      },
    });
  }
}

/** Scrubbed with the wheel: the content column rises into place as the tile comes in, and (motion only) lifts away
 * as it leaves. Nothing on screen is ever dimmed. */
function scrubInners(acts: HTMLElement[], gsap: Gsap, motion: boolean): void {
  acts.forEach((act, i) => {
    const inner = act.querySelector<HTMLElement>(INNER);
    if (!inner) return;
    const enterFrom = motion ? { y: FLOW.riseY, opacity: FLOW.riseOpacity } : { opacity: FLOW.riseOpacity };
    gsap.fromTo(inner, enterFrom, {
      y: 0,
      opacity: 1,
      ease: 'none',
      immediateRender: false,
      scrollTrigger: { trigger: act, start: 'top bottom', end: `clamp(${FLOW.riseEnd})`, scrub: true },
    });
    if (!motion || i === acts.length - 1) return; // the last tile never leaves; calm mode has no hand-off
    gsap.to(inner, {
      y: -FLOW.liftY,
      ease: 'none',
      immediateRender: false,
      scrollTrigger: { trigger: act, start: FLOW.leaveStart, end: 'bottom top', scrub: true },
    });
  });
}

function driftPlates(plates: HTMLElement[], gsap: Gsap): void {
  for (const plate of plates) {
    gsap.fromTo(
      plate,
      { yPercent: -FLOW.platePercent, scale: FLOW.plateScale },
      {
        yPercent: FLOW.platePercent,
        scale: FLOW.plateScale,
        ease: 'none',
        scrollTrigger: { trigger: plate.parentElement ?? plate, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  }
}

/**
 * Effect 4: the flow between sections, while the wheel turns.
 * - Entrance: `html.fx-flow` arms the hidden start states in CSS (shared.css, desk.css); each section turns `.is-in`
 *   once it arrives, which plays its beats: the meta rule draws across, the lead and actions rise, the desk monitor
 *   powers on and the chibi hops onto the desk.
 * - Scrub: each section's content rises into place with the scroll and (motion only) lifts away as the next one
 *   takes over.
 * - Depth (motion only): every section plate drifts against the scroll inside its frame.
 * With `motion: false` (reduced motion) every beat is opacity only. Without this effect (no JS, GSAP failed) nothing
 * is hidden: the class is never set. Returns a cleanup that reverts every tween and removes every class it added.
 */
export function createSectionFlow({ motion }: FlowOptions): Effect {
  return (root, { gsap, ScrollTrigger }) => {
    const acts = Array.from(root.querySelectorAll<HTMLElement>(ACTS));
    const plates = motion ? Array.from(root.querySelectorAll<HTMLElement>(PLATES)) : [];
    if (acts.length === 0 && plates.length === 0) return undefined;
    const html = (root as Partial<Document>).documentElement ?? null;
    html?.classList.add('fx-flow');
    const ctx = gsap.context(() => {
      markArrivals(acts, ScrollTrigger);
      scrubInners(acts, gsap, motion);
      driftPlates(plates, gsap);
    });
    return () => {
      ctx.revert();
      html?.classList.remove('fx-flow');
      for (const act of acts) act.classList.remove('is-in');
    };
  };
}

export const sectionFlow: Effect = createSectionFlow({ motion: true });
export const sectionFlowCalm: Effect = createSectionFlow({ motion: false });
