/**
 * Scroll effects: the hero scrub and the acts below it (docs/research/motion-stack.md).
 * Lazy chunk: page.ts imports this module after Lenis starts, so GSAP stays off the critical path.
 * All triggers live in one gsap.matchMedia context: reduced motion builds only the calm set (the same scroll rhythm as
 * fades, no movement), and `dispose()` reverts everything.
 */
import { artifactFade, artifactReveal } from './effects/artifact-reveal';
import { deskParallax } from './effects/desk-parallax';
import { DESKTOP_QUERY, MOTION_OK_QUERY } from './effects/math';
import { heroScrub } from './effects/hero-scrub';
import { logoHandoff } from './effects/logo-handoff';
import { sectionFlow, sectionFlowCalm } from './effects/section-flow';
import { splitLines } from './effects/split-lines';
import type { Effect, Fx } from './effects/types';

export interface ActsHandle {
  dispose(): void;
}

export interface ActsDeps {
  fx: Fx;
  doc: Document;
  /** Subscribe to Lenis scroll ticks; returns unsubscribe. */
  onScroll(cb: () => void): () => void;
}

const ALL_MOTION: readonly Effect[] = [heroScrub, logoHandoff, sectionFlow, artifactReveal, splitLines];
const DESKTOP_ONLY: readonly Effect[] = [deskParallax];
/** Reduced motion: the same scroll rhythm as fades only (no movement, no parallax, no hero scrub, no line masks). */
const CALM: readonly Effect[] = [sectionFlowCalm, artifactFade];

function runEffects(effects: readonly Effect[], root: ParentNode, fx: Fx): Array<() => void> {
  const cleanups: Array<() => void> = [];
  for (const effect of effects) {
    const cleanup = effect(root, fx);
    if (cleanup) cleanups.push(cleanup);
  }
  return cleanups;
}

/** Build the ScrollTrigger context. Pure orchestration over injected GSAP (unit tested with fakes). */
export function createActs({ fx, doc, onScroll }: ActsDeps): ActsHandle {
  const { gsap, ScrollTrigger, SplitText } = fx;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(0);
  const offScroll = onScroll(() => ScrollTrigger.update());
  const mm = gsap.matchMedia();
  mm.add({ ok: MOTION_OK_QUERY, desktop: DESKTOP_QUERY }, (ctx) => {
    const { ok, desktop } = ctx.conditions ?? {};
    if (!ok) {
      const calm = runEffects(CALM, doc, fx);
      return () => calm.forEach((fn) => fn());
    }
    const cleanups = [
      ...runEffects(ALL_MOTION, doc, fx),
      ...(desktop ? runEffects(DESKTOP_ONLY, doc, fx) : []),
    ];
    return () => cleanups.forEach((fn) => fn());
  });
  ScrollTrigger.refresh();
  let disposed = false;
  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      mm.revert();
      offScroll();
      ScrollTrigger.clearScrollMemory();
    },
  };
}

async function loadFx(): Promise<Fx> {
  const [{ gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/SplitText'),
  ]);
  return { gsap, ScrollTrigger, SplitText };
}

/** Wait for webfonts and one frame so line splits and trigger positions measure final layout. */
async function layoutReady(doc: Document): Promise<void> {
  await doc.fonts.ready;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

export interface ActsController {
  /** Load GSAP and build. Re-entrant: a stale (superseded) load builds nothing. */
  init(onScroll: (cb: () => void) => () => void): Promise<void>;
  /** Revert everything. Idempotent. */
  dispose(): void;
}

export function createActsController(
  doc: Document,
  load: () => Promise<Fx> = loadFx,
  ready: (d: Document) => Promise<void> = layoutReady,
): ActsController {
  let token = 0;
  let handle: ActsHandle | null = null;
  return {
    async init(onScroll): Promise<void> {
      const mine = ++token;
      handle?.dispose();
      handle = null;
      const fx = await load();
      await ready(doc);
      if (mine !== token) return;
      handle = createActs({ fx, doc, onScroll });
    },
    dispose(): void {
      token += 1;
      handle?.dispose();
      handle = null;
    },
  };
}
