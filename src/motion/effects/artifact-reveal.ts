import type { Effect } from './types';
import { REVEAL_CLIP_FROM, REVEAL_OFFSET_PX, REVEAL_SECONDS } from './math';

/** Reduced motion: the same once-only entrance as a plain fade (no rise, no clip). */
export const artifactFade: Effect = (root, { gsap }) => {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-fx~="artifact"]'))) {
    gsap.from(el, {
      opacity: 0,
      duration: REVEAL_SECONDS,
      ease: 'power1.out',
      clearProps: 'opacity',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  }
};

/** Effect 1: each section artifact (`[data-fx~="artifact"]`) enters once: it rises while a clip opens from a
 * slightly inset rounded window to the full box. Body text is never revealed. */
export const artifactReveal: Effect = (root, { gsap }) => {
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-fx~="artifact"]'));
  for (const el of targets) {
    gsap.from(el, {
      opacity: 0,
      y: REVEAL_OFFSET_PX,
      clipPath: REVEAL_CLIP_FROM,
      duration: REVEAL_SECONDS,
      ease: 'expo.out',
      clearProps: 'opacity,transform,clipPath',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  }
};
