/**
 * Scroll and hover motion built on Motion (motion.dev, vanilla), borrowed from the MotionSites "Safari Lodge" grammar:
 * - Blinds: section photos open through vertical stripes as they scroll in (scroll-linked mask, --blind 0 -> 1).
 * - Word reveal: lead paragraphs light up word by word with the scroll (each word's opacity follows the progress).
 * - Card lift: glass cards and partner cards rise a little on hover with a spring, and settle back.
 * Nothing runs under prefers-reduced-motion (the page is complete without it). Pure helpers are unit tested.
 */
import { animate, hover, scroll } from 'motion';

export const BLINDS_SELECTOR = '.act:not(#desk) img.plate, .desk-stage, [data-fx~="blinds"]';
export const REVEAL_SELECTOR = '.act .lead:not([data-no-reveal])';
export const LIFT_SELECTOR = '.act .glass-card, .partner-row > li';
/** Opacity of a word before the scroll reaches it. */
export const WORD_REST = 0.22;
export const LIFT_PX = 6;

/** Pure: the opacity of word `i` of `n` at reveal progress `p` (0..1): words light up in order. */
export function wordOpacity(i: number, n: number, p: number, rest: number = WORD_REST): number {
  if (!(n > 0)) return 1;
  const k = Math.min(1, Math.max(0, p * n - i));
  return rest + (1 - rest) * k;
}

/** Pure: split text into words, keeping single spaces between them (screen readers read the same sentence). */
export function splitWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function blinds(el: HTMLElement): () => void {
  el.classList.add('fx-blinds');
  return scroll((p: number) => el.style.setProperty('--blind', p.toFixed(3)), {
    target: el,
    offset: ['start end', 'start 45%'],
  });
}

function revealWords(el: HTMLElement): () => void {
  const words = splitWords(el.textContent ?? '');
  if (words.length < 3 || el.children.length > 0) return () => undefined;
  const original = el.textContent ?? '';
  const spans = words.map((w) => {
    const s = document.createElement('span');
    s.className = 'fx-word';
    s.textContent = w;
    return s;
  });
  el.replaceChildren(...spans.flatMap((s, i) => (i ? [document.createTextNode(' '), s] : [s])));
  const stop = scroll(
    (p: number) => spans.forEach((s, i) => s.style.setProperty('opacity', wordOpacity(i, spans.length, p).toFixed(3))),
    { target: el, offset: ['start 90%', 'end 55%'] },
  );
  return () => {
    stop();
    el.textContent = original;
  };
}

function lift(el: Element): () => void {
  return hover(el, (target) => {
    animate(target, { y: -LIFT_PX }, { type: 'spring', stiffness: 380, damping: 26 });
    return () => animate(target, { y: 0 }, { type: 'spring', stiffness: 380, damping: 30 });
  });
}

/** Wire everything; returns the teardown. A no-op under reduced motion. */
export function initMotionFx(doc: Document = document, win: Window = window): () => void {
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => undefined;
  const stops = [
    ...Array.from(doc.querySelectorAll<HTMLElement>(BLINDS_SELECTOR)).map(blinds),
    ...Array.from(doc.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)).map(revealWords),
    ...Array.from(doc.querySelectorAll(LIFT_SELECTOR)).map(lift),
  ];
  return () => stops.forEach((stop) => stop());
}

if (typeof document !== 'undefined') initMotionFx();
