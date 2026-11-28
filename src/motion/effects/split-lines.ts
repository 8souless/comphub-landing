import type { Effect } from './types';
import { LINE_REVEAL_SECONDS, LINE_STAGGER_SECONDS } from './math';

/** Effect 2: masked line reveal on every `[data-fx~="split-lines"]` heading (once). */
export const splitLines: Effect = (root, { gsap, SplitText }) => {
  const heads = Array.from(root.querySelectorAll<HTMLElement>('[data-fx~="split-lines"]'));
  for (const el of heads) {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 110,
          duration: LINE_REVEAL_SECONDS,
          ease: 'power4.out',
          stagger: LINE_STAGGER_SECONDS,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        }),
    });
  }
};
