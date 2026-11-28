// Past-events arc carousel ("coverflow"): cards fan out along a gentle curve around the centred one, which is larger,
// raised and fully opaque. One fractional position (a Motion value) drives every card, so drag, wheel, buttons,
// keys and clicks all share the same spring. transform / opacity only, written through the CSSOM (strict CSP).
// Reduced motion: a flat strip, no rotation or arc, and changes jump instantly. Phones: the arc flattens to a strip.
import { animate, motionValue } from 'motion';
import type { RowView } from '../lib/tournaments-view';
import { fillPastDetail, pastSlide } from './tournaments-dom';

export interface ArcLayout {
  /** Distance between card centres, px. */
  spacing: number;
  /** Drop of a card one step from the centre, px (grows with the square of the offset). */
  lift: number;
  /** Rotation per step, degrees. */
  rotate: number;
  /** Scale lost per step. */
  scaleStep: number;
  /** Opacity lost per step. */
  fadeStep: number;
  /** Cards further than this from the centre are hidden. */
  reach: number;
}

export interface SlidePose {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
  z: number;
  hidden: boolean;
}

/** Cards overlap by about 40% on the arc; on the flat strip they sit side by side with a 16px gap. */
const ARC_OVERLAP = 0.6;
const FLAT_GAP = 16;
const MAX_STEPS = 3;
const RUBBER = 0.35;
/** A release faster than this (slides/s) moves at least one slide even after a short drag. */
const FLICK = 0.6;
/** Share of the release velocity added to the settle target (s). */
const PROJECT_S = 0.18;
const DRAG_THRESHOLD_PX = 6;
const WHEEL_SETTLE_MS = 140;
const SPRING = { type: 'spring', stiffness: 260, damping: 32, mass: 1 } as const;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Pure: the geometry for a card width. `flat` (phones, reduced motion) drops the curve and the rotation. */
export function layoutFor(cardWidth: number, flat: boolean): ArcLayout {
  const w = Math.max(1, cardWidth);
  return flat
    ? { spacing: w + FLAT_GAP, lift: 0, rotate: 0, scaleStep: 0.06, fadeStep: 0.3, reach: 2 }
    : { spacing: w * ARC_OVERLAP, lift: w * 0.05, rotate: 5, scaleStep: 0.13, fadeStep: 0.27, reach: MAX_STEPS };
}

/** Pure: where a card sits for its offset from the centre (negative = left). */
export function slidePose(offset: number, layout: ArcLayout): SlidePose {
  const d = Number.isFinite(offset) ? offset : 0;
  const steps = Math.min(Math.abs(d), MAX_STEPS);
  return {
    x: d * layout.spacing,
    y: steps * steps * layout.lift,
    rotate: clamp(d, -MAX_STEPS, MAX_STEPS) * layout.rotate,
    scale: 1 - steps * layout.scaleStep,
    opacity: clamp(1 - steps * layout.fadeStep, 0, 1),
    z: 100 - Math.round(Math.abs(d) * 10),
    hidden: Math.abs(d) > layout.reach + 0.5,
  };
}

export const poseTransform = (p: SlidePose): string =>
  `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.rotate.toFixed(3)}deg) scale(${p.scale.toFixed(4)})`;

/** Pure: a dragged position, with resistance past either end. */
export function rubberBand(pos: number, count: number): number {
  const max = Math.max(0, count - 1);
  if (pos < 0) return pos * RUBBER;
  if (pos > max) return max + (pos - max) * RUBBER;
  return pos;
}

/** Pure: the slide a release lands on, from the position and its velocity (slides per second). */
export function settleIndex(pos: number, velocity: number, count: number): number {
  if (count <= 0) return 0;
  const v = Number.isFinite(velocity) ? velocity : 0;
  const start = Math.round(pos);
  let target = Math.round(pos + v * PROJECT_S);
  if (target === start && Math.abs(v) > FLICK) target = start + Math.sign(v);
  return clamp(target, 0, count - 1);
}

/** "02": the outlined index under the carousel. */
export const indexLabel = (i: number): string => String(Math.max(0, Math.floor(i)) + 1).padStart(2, '0');

export interface CarouselHandle {
  update(rows: readonly RowView[]): void;
  destroy(): void;
}

interface Parts {
  track: HTMLElement;
  prev: HTMLButtonElement;
  next: HTMLButtonElement;
  detail: HTMLElement;
}

function partsOf(region: HTMLElement): Parts | null {
  const track = region.querySelector<HTMLElement>('[data-pc-track]');
  const prev = region.querySelector<HTMLButtonElement>('[data-pc-prev]');
  const next = region.querySelector<HTMLButtonElement>('[data-pc-next]');
  const detail = region.querySelector<HTMLElement>('[data-pc-detail]');
  return track && prev && next && detail ? { track, prev, next, detail } : null;
}

/** The details swap with a short fade (and, with motion allowed, a small rise); transform / opacity only. */
function crossfade(detail: HTMLElement): void {
  const copy = detail.querySelector<HTMLElement>('.pc-detail-copy');
  if (!copy) return;
  const keyframes = reducedMotion() ? { opacity: [0.35, 1] } : { opacity: [0.35, 1], y: [8, 0] };
  animate(copy, keyframes, { duration: 0.28, ease: 'easeOut' });
}

const reducedMotion = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = (): boolean => matchMedia('(max-width: 640px)').matches;

/** Wires the carousel inside `region`. Returns null when the markup is missing. */
export function mountCarousel(region: HTMLElement): CarouselHandle | null {
  const parts = partsOf(region);
  if (!parts) return null;
  const { track, prev, next, detail } = parts;
  const pos = motionValue(0);
  let rows: readonly RowView[] = [];
  let slides: HTMLElement[] = [];
  let active = -1;
  let layout = layoutFor(1, true);
  let wheelTimer = 0;
  const cleanups: (() => void)[] = [];

  const paint = (p: number): void => {
    slides.forEach((slide, i) => {
      const pose = slidePose(i - p, layout);
      slide.style.transform = poseTransform(pose);
      slide.style.opacity = pose.opacity.toFixed(3);
      slide.style.zIndex = String(pose.z);
      slide.style.visibility = pose.hidden ? 'hidden' : 'visible';
    });
    setActive(clamp(Math.round(p), 0, Math.max(0, rows.length - 1)));
  };

  const setActive = (i: number): void => {
    const row = rows[i];
    if (i === active || !row) return;
    const first = active === -1;
    const actionFocused = detail.contains(document.activeElement) ? document.activeElement?.getAttribute('data-action') : null;
    active = i;
    slides.forEach((s, n) => {
      s.classList.toggle('is-active', n === i);
      if (n === i) s.setAttribute('aria-current', 'true');
      else s.removeAttribute('aria-current');
    });
    fillPastDetail(detail, row, i, rows.length);
    if (!first) crossfade(detail);
    prev.setAttribute('aria-disabled', String(i <= 0));
    next.setAttribute('aria-disabled', String(i >= rows.length - 1));
    if (actionFocused) {
      const same = detail.querySelector<HTMLElement>(`[data-action="${actionFocused}"]`) ?? detail.querySelector<HTMLElement>('[data-action]');
      (same ?? track).focus({ preventScroll: true });
    }
  };

  const unsubscribe = pos.on('change', paint);
  cleanups.push(unsubscribe);

  const goTo = (i: number): void => {
    const target = clamp(i, 0, Math.max(0, rows.length - 1));
    pos.stop();
    if (reducedMotion()) {
      pos.jump(target);
      paint(target);
      return;
    }
    animate(pos, target, SPRING);
  };

  const relayout = (): void => {
    const width = slides[0]?.offsetWidth ?? track.clientWidth;
    layout = layoutFor(width, phone() || reducedMotion());
    region.toggleAttribute('data-pc-flat', phone() || reducedMotion());
    paint(pos.get());
  };

  // Buttons and keys
  const step = (dir: 1 | -1) => (): void => goTo(Math.round(pos.get()) + dir);
  prev.addEventListener('click', step(-1));
  next.addEventListener('click', step(1));
  const onKey = (e: KeyboardEvent): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const map: Record<string, number> = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: rows.length - 1 };
    const target = map[e.key];
    if (target === undefined || !rows.length) return;
    e.preventDefault();
    goTo(target);
  };
  region.addEventListener('keydown', onKey);

  // Wheel / trackpad: horizontal intent only, vertical scrolling passes through to the page.
  const onWheel = (e: WheelEvent): void => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || rows.length < 2) return;
    e.preventDefault();
    pos.stop();
    pos.set(rubberBand(pos.get() + e.deltaX / layout.spacing, rows.length));
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => goTo(Math.round(pos.get())), WHEEL_SETTLE_MS);
  };
  track.addEventListener('wheel', onWheel, { passive: false });

  cleanups.push(wireDrag(track, pos, () => rows.length, () => layout.spacing, goTo));

  const ro = 'ResizeObserver' in window ? new ResizeObserver(relayout) : null;
  ro?.observe(region);
  cleanups.push(() => ro?.disconnect());

  return {
    update(next: readonly RowView[]): void {
      const keepSlug = rows[active]?.slug;
      rows = next;
      slides = next.map((row, i) => pastSlide(row, i, next.length));
      track.replaceChildren(...slides);
      const kept = next.findIndex((r) => r.slug === keepSlug);
      const start = kept === -1 ? 0 : kept;
      active = -1;
      pos.stop();
      pos.jump(start);
      relayout();
    },
    destroy(): void {
      window.clearTimeout(wheelTimer);
      region.removeEventListener('keydown', onKey);
      track.removeEventListener('wheel', onWheel);
      cleanups.forEach((fn) => fn());
    },
  };
}

type Pos = ReturnType<typeof motionValue<number>>;

/** Pointer drag / swipe on the track; a tap (under the threshold) on a side card centres that card. */
function wireDrag(track: HTMLElement, pos: Pos, count: () => number, spacing: () => number, goTo: (i: number) => void): () => void {
  let id: number | null = null;
  let startX = 0;
  let startY = 0;
  let startPos = 0;
  let dragging = false;

  const down = (e: PointerEvent): void => {
    if (e.button !== 0 || id !== null) return;
    id = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startPos = pos.get();
    dragging = false;
  };
  const move = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - startX;
    if (!dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD_PX || Math.abs(dx) < Math.abs(e.clientY - startY)) return;
      dragging = true;
      pos.stop();
      startPos = pos.get();
      startX = e.clientX;
      track.setPointerCapture(e.pointerId);
      track.classList.add('is-dragging');
      return;
    }
    pos.set(rubberBand(startPos - dx / spacing(), count()));
  };
  const up = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    id = null;
    track.classList.remove('is-dragging');
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
    if (dragging) {
      goTo(settleIndex(pos.get(), pos.getVelocity(), count()));
      return;
    }
    if (e.type !== 'pointerup') return;
    const slide = (e.target as Element | null)?.closest<HTMLElement>('[data-slide]');
    const index = slide ? Number(slide.dataset.slide) : NaN;
    if (Number.isInteger(index)) goTo(index);
  };
  const noNativeDrag = (e: Event): void => e.preventDefault();

  track.addEventListener('pointerdown', down);
  track.addEventListener('pointermove', move);
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);
  track.addEventListener('dragstart', noNativeDrag);
  return () => {
    track.removeEventListener('pointerdown', down);
    track.removeEventListener('pointermove', move);
    track.removeEventListener('pointerup', up);
    track.removeEventListener('pointercancel', up);
    track.removeEventListener('dragstart', noNativeDrag);
  };
}
