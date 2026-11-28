import type { Effect } from './types';
import { HERO_DRIFT } from './math';

/**
 * Effect 0: the hero holds for its run (CSS sticky) while the plate drifts (parallax), the huge Operator scales down
 * and drifts, the edge-to-edge COMPHUB word grows as its halves travel to opposite edges and its tracking tightens
 * (textLength), and the copy and corner labels lift away. Scrubbed against the section's own scroll distance;
 * no pin-spacer, so touch scrolling stays native. logo-handoff.ts uses the same range. Built inside a gsap.context
 * whose revert is returned, so the timeline, its ScrollTrigger and every inline style it wrote go away on cleanup.
 */
function textLength(el: Element | null): number {
  const n = Number(el?.getAttribute('textLength'));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export const heroScrub: Effect = (root, { gsap }) => {
  const hero = root.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const q = (sel: string): HTMLElement | null => hero.querySelector<HTMLElement>(sel);
  const back = q('[data-hero-back]');
  const subject = q('[data-hero-subject]');
  const word = q('[data-hero-word]');
  const comp = hero.querySelector<SVGTextElement>('[data-word-comp]');
  const hub = hero.querySelector<SVGTextElement>('[data-word-hub]');
  const copy = q('[data-hero-copy]');
  const meta = Array.from(hero.querySelectorAll<HTMLElement>('[data-hero-meta]'));
  const skip = q('[data-hero-skip]');
  const d = HERO_DRIFT;
  const ctx = gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none', duration: 1 },
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
    });
    if (back) tl.to(back, { scale: d.plateScale, yPercent: d.plateY }, 0);
    if (subject) tl.to(subject, { scale: d.operatorScale, xPercent: d.operatorX, yPercent: d.operatorY }, 0);
    if (word) tl.to(word, { scale: d.wordScale, ease: 'power1.in' }, 0);
    const compLen = textLength(comp);
    const hubLen = textLength(hub);
    if (comp && compLen) tl.to(comp, { xPercent: -d.wordSplit, attr: { textLength: compLen * d.wordTrack } }, 0);
    if (hub && hubLen) tl.to(hub, { xPercent: d.wordSplit, attr: { textLength: hubLen * d.wordTrack } }, 0);
    if (copy) tl.to(copy, { opacity: 0, y: d.copyY, duration: 0.5 }, 0);
    if (meta.length) tl.to(meta, { opacity: 0, duration: 0.4 }, 0);
    if (skip) tl.to(skip, { opacity: 0, duration: 0.2 }, 0);
  });
  return () => ctx.revert();
};
