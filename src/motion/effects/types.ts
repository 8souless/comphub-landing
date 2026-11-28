import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as ScrollTriggerStatic } from 'gsap/ScrollTrigger';
import type { SplitText as SplitTextStatic } from 'gsap/SplitText';

/** The GSAP pieces every effect needs, injected so effects stay testable. */
export interface Fx {
  gsap: typeof Gsap;
  ScrollTrigger: typeof ScrollTriggerStatic;
  SplitText: typeof SplitTextStatic;
}

/** One effect: builds triggers for `root`; may return a cleanup run on revert. */
export type Effect = (root: ParentNode, fx: Fx) => void | (() => void);
