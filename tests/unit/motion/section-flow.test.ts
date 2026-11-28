import { describe, expect, it, vi } from 'vitest';
import { FLOW } from '../../../src/motion/effects/math';
import { createSectionFlow, sectionFlow, sectionFlowCalm } from '../../../src/motion/effects/section-flow';
import type { Fx } from '../../../src/motion/effects/types';

function classList() {
  const set = new Set<string>();
  return { set, add: (c: string) => set.add(c), remove: (c: string) => set.delete(c) };
}

interface Trigger {
  trigger: unknown;
  start: string;
  once: boolean;
  onEnter(): void;
  onRefresh(s: { progress: number }): void;
}

function setup(actCount: number, plateCount: number) {
  const html = { classList: classList() };
  const inners = Array.from({ length: actCount }, () => ({}));
  const acts = inners.map((inner) => ({ classList: classList(), querySelector: () => inner }));
  const frame = {};
  const plates = Array.from({ length: plateCount }, () => ({ parentElement: frame }));
  const root = {
    documentElement: html,
    querySelectorAll: (s: string) => (s.includes('img.plate') ? plates : s === '.act' ? acts : []),
  } as unknown as ParentNode;
  const triggers: Trigger[] = [];
  const fromTo = vi.fn();
  const to = vi.fn();
  const revert = vi.fn();
  const gsap = {
    context: vi.fn((fn: () => void) => {
      fn();
      return { revert };
    }),
    fromTo,
    to,
  };
  const ScrollTrigger = { create: vi.fn((c: Trigger) => triggers.push(c)) };
  const fx = { gsap, ScrollTrigger } as unknown as Fx;
  return { root, fx, html, acts, inners, plates, frame, triggers, fromTo, to, revert };
}

const callsOn = (fn: ReturnType<typeof vi.fn>, target: unknown) => fn.mock.calls.filter((c) => c[0] === target);

describe('sectionFlow (motion)', () => {
  it('arms the entrance states and marks each section once it arrives (also when already past on refresh)', () => {
    const t = setup(3, 0);
    const cleanup = sectionFlow(t.root, t.fx);
    expect(t.html.classList.set.has('fx-flow')).toBe(true);
    expect(t.triggers).toHaveLength(3);
    expect(t.triggers.every((c) => c.once && c.start === `clamp(${FLOW.enterAt})`)).toBe(true);
    t.triggers[1]!.onEnter();
    expect(t.acts[1]!.classList.set.has('is-in')).toBe(true);
    expect(t.acts[0]!.classList.set.has('is-in')).toBe(false);
    t.triggers[2]!.onRefresh({ progress: 0 });
    expect(t.acts[2]!.classList.set.has('is-in')).toBe(false);
    t.triggers[2]!.onRefresh({ progress: 0.4 });
    expect(t.acts[2]!.classList.set.has('is-in')).toBe(true);
    (cleanup as () => void)();
    expect(t.revert).toHaveBeenCalledTimes(1);
    expect(t.html.classList.set.has('fx-flow')).toBe(false);
    expect(t.acts[1]!.classList.set.has('is-in')).toBe(false);
  });

  it('scrubs each content column in with the wheel, and out again except for the last section', () => {
    const t = setup(3, 0);
    sectionFlow(t.root, t.fx);
    const [enter] = callsOn(t.fromTo, t.inners[0]);
    expect(enter![1]).toEqual({ y: FLOW.riseY, opacity: FLOW.riseOpacity });
    expect(enter![2]).toMatchObject({ y: 0, opacity: 1, ease: 'none' });
    expect(enter![2].scrollTrigger).toMatchObject({ trigger: t.acts[0], start: 'top bottom', scrub: true });
    expect(enter![2].scrollTrigger.end).toBe(`clamp(${FLOW.riseEnd})`);
    const [leave] = callsOn(t.to, t.inners[0]);
    expect(leave![1]).toMatchObject({ y: -FLOW.liftY });
    expect(leave![1]).not.toHaveProperty('opacity'); // leaving content is never dimmed
    expect(leave![1].scrollTrigger).toMatchObject({ start: FLOW.leaveStart, end: 'bottom top', scrub: true });
    expect(callsOn(t.to, t.inners[2])).toHaveLength(0);
  });

  it('drifts every plate in its frame, small enough never to show a frame edge', () => {
    const t = setup(1, 2);
    sectionFlow(t.root, t.fx);
    const plateCalls = t.fromTo.mock.calls.filter((c) => t.plates.includes(c[0]));
    expect(plateCalls).toHaveLength(2);
    expect(plateCalls[0]![1]).toEqual({ yPercent: -FLOW.platePercent, scale: FLOW.plateScale });
    expect(plateCalls[0]![2].scrollTrigger.trigger).toBe(t.frame);
    expect(FLOW.platePercent).toBeLessThanOrEqual(((FLOW.plateScale - 1) / 2) * 100);
  });

  it('builds nothing and hides nothing without sections or plates', () => {
    const t = setup(0, 0);
    expect(sectionFlow(t.root, t.fx)).toBeUndefined();
    expect(t.html.classList.set.has('fx-flow')).toBe(false);
  });
});

describe('sectionFlowCalm (reduced motion)', () => {
  it('keeps the entrance and the scrub as opacity only, with no plate drift', () => {
    const t = setup(2, 2);
    sectionFlowCalm(t.root, t.fx);
    expect(t.html.classList.set.has('fx-flow')).toBe(true);
    expect(t.triggers).toHaveLength(2);
    const [enter] = callsOn(t.fromTo, t.inners[0]);
    expect(enter![1]).toEqual({ opacity: FLOW.riseOpacity });
    expect(callsOn(t.to, t.inners[0])).toHaveLength(0); // no hand-off movement
    expect(t.fromTo.mock.calls.filter((c) => t.plates.includes(c[0]))).toHaveLength(0);
  });

  it('is the same factory with motion off', () => {
    const t = setup(1, 0);
    createSectionFlow({ motion: false })(t.root, t.fx);
    expect(callsOn(t.fromTo, t.inners[0])[0]![1]).toEqual({ opacity: FLOW.riseOpacity });
  });
});
