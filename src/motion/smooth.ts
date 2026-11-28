/**
 * Lenis smooth scrolling for the document-scroll page.
 *
 * rAF setup: `autoRaf: true` makes Lenis drive itself from its own
 * requestAnimationFrame loop, so GSAP's ticker does not drive it; scroll-acts.ts
 * subscribes through `onScroll` to feed ScrollTrigger.update. Lenis never gets wheel events preventDefault'ed by us; it
 * handles the wheel itself. Disabled entirely (native scroll) under
 * prefers-reduced-motion, `?lenis=0`, or without a window.
 *
 * Anchor offset: html { scroll-padding-top: 88px } (shared.css) is the one source. Native scrollIntoView honours it,
 * and Lenis reads the same container scroll-padding-top (plus the target's scroll-margin-top) for element targets,
 * so no offset is passed here (passing one would double it; tests/e2e/a11y.spec.ts asserts the landing spot).
 */
import Lenis from 'lenis';

const LERP = 0.1;
const SETTLE_MS = 900;

export interface LenisLike {
  start(): void;
  stop(): void;
  destroy(): void;
  scrollTo(target: number | Element, opts?: { onComplete?: () => void }): void;
  /** Subscribe to scroll updates; returns the unsubscribe function. */
  on(event: 'scroll', cb: () => void): () => void;
}

export interface SmoothOptions {
  reducedMotion?: boolean;
  search?: string;
  hasWindow?: boolean;
  win?: Window;
  create?: (opts: { lerp: number; autoRaf: boolean }) => LenisLike;
  /** Max wait for a native smooth scroll to settle when `scrollend` never fires. */
  settleMs?: number;
}

export interface Smooth {
  start(): void;
  stop(): void;
  /** True while Lenis is running (not disabled, stopped or destroyed). */
  isActive(): boolean;
  scrollTo(target: number | Element, opts?: { onComplete?: () => void }): Promise<void>;
  /** Run `cb` on every Lenis scroll tick. No-op (returns a no-op unsubscribe) when Lenis is not running. */
  onScroll(cb: () => void): () => void;
  destroy(): void;
}

export function smoothDisabled(reducedMotion: boolean, search: string): boolean {
  return reducedMotion || new URLSearchParams(search).get('lenis') === '0';
}

function nativeScroll(win: Window, target: number | Element, behavior: ScrollBehavior, settleMs: number): Promise<void> {
  if (typeof target === 'number') win.scrollTo({ top: target, behavior });
  else target.scrollIntoView({ behavior, block: 'start' });
  if (behavior === 'auto') return Promise.resolve();
  return new Promise((resolve) => {
    const done = (): void => {
      win.removeEventListener('scrollend', done);
      resolve();
    };
    win.addEventListener('scrollend', done);
    setTimeout(done, settleMs);
  });
}

export function createSmooth(options: SmoothOptions = {}): Smooth {
  const realWin = typeof window === 'undefined' ? undefined : window;
  const win = options.win ?? realWin;
  const hasWindow = options.hasWindow ?? win !== undefined;
  const reduced =
    options.reducedMotion ?? (realWin?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? false);
  const search = options.search ?? realWin?.location.search ?? '';
  const disabled = !hasWindow || smoothDisabled(reduced, search);
  const create = options.create ?? ((o) => new Lenis(o) as LenisLike);
  const settleMs = options.settleMs ?? SETTLE_MS;
  let lenis: LenisLike | null = null;
  let stopped = false;

  return {
    start(): void {
      if (disabled) return;
      if (lenis === null) lenis = create({ lerp: LERP, autoRaf: true });
      else if (stopped) lenis.start();
      stopped = false;
    },
    stop(): void {
      if (lenis === null || stopped) return;
      lenis.stop();
      stopped = true;
    },
    isActive: () => lenis !== null && !stopped,
    scrollTo(target, opts): Promise<void> {
      if (lenis !== null && !stopped) {
        const l = lenis;
        return new Promise((resolve) =>
          l.scrollTo(target, {
            onComplete: () => {
              opts?.onComplete?.();
              resolve();
            },
          }),
        );
      }
      if (!hasWindow || win === undefined) return Promise.resolve();
      return nativeScroll(win, target, reduced ? 'auto' : 'smooth', settleMs).then(() => opts?.onComplete?.());
    },
    onScroll(cb): () => void {
      if (lenis === null) return () => undefined;
      return lenis.on('scroll', cb);
    },
    destroy(): void {
      lenis?.destroy();
      lenis = null;
      stopped = false;
    },
  };
}
