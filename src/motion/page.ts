/**
 * Page entry for scrolling: Lenis smooth scroll, ScrollTrigger effects (lazy GSAP chunk), in-page anchors and
 * eased keyboard scrolling. Normal document scroll everywhere: no fixed stage, no scroll hijacking.
 * The opening film lives in src/scripts/intro.ts and is independent of this module.
 */
import type { ActsController } from './scroll-acts';
import { initAnchors } from './anchors';
import { createSmooth } from './smooth';
import { createSmoothKeys } from './smooth-keys';

function warn(error: unknown): void {
  if (import.meta.env.DEV) console.warn('[page]', error);
}

async function startActs(onScroll: (cb: () => void) => () => void): Promise<ActsController> {
  const { createActsController } = await import('./scroll-acts');
  const controller = createActsController(document);
  await controller.init(onScroll);
  return controller;
}

export function startPage(): void {
  const smooth = createSmooth();
  smooth.start();
  initAnchors({ doc: document, win: window, scrollTo: (target) => smooth.scrollTo(target) });
  createSmoothKeys({
    target: window,
    isActive: () => smooth.isActive(),
    scrollTo: (y) => smooth.scrollTo(y),
    getScrollY: () => window.scrollY,
    getMaxScroll: () => document.documentElement.scrollHeight - window.innerHeight,
    getViewportHeight: () => window.innerHeight,
  });
  startActs((cb) => smooth.onScroll(cb)).catch(warn);
}

if (typeof document !== 'undefined') startPage();
