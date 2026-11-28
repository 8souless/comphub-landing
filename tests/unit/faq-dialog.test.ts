import { beforeEach, describe, expect, it, vi } from 'vitest';

const motion = vi.hoisted(() => ({
  animate: vi.fn(() => ({ stop: vi.fn() })),
  inView: vi.fn(),
}));
vi.mock('motion', () => motion);

import {
  ANSWER_DELAY_S,
  createFaqController,
  enterPlan,
  initFaqDialogs,
  mountFaqDialog,
  nextTabIndex,
  readItems,
  type FaqView,
} from '../../src/scripts/faq-dialog';

// ---------- A tiny fake DOM: just what faq-dialog.ts touches ----------
type Listener = (e: { key: string; preventDefault: () => void }) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  listeners: Record<string, Listener[]> = {};
  dataset: Record<string, string> = {};
  hidden = true;
  tabIndex = 0;
  textContent: string | null;
  id: string;
  focus = vi.fn();
  scrollIntoView = vi.fn();
  style = {
    props: {} as Record<string, string>,
    setProperty(k: string, v: string) {
      this.props[k] = v;
    },
    removeProperty(k: string) {
      delete this.props[k];
    },
  };
  children: Record<string, FakeEl | FakeEl[]>;

  constructor(opts: { text?: string; id?: string; children?: Record<string, FakeEl | FakeEl[]> } = {}) {
    this.textContent = opts.text ?? null;
    this.id = opts.id ?? '';
    this.children = opts.children ?? {};
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  addEventListener(type: string, fn: Listener): void {
    (this.listeners[type] ??= []).push(fn);
  }
  fire(type: string, key = ''): { prevented: boolean } {
    const res = { prevented: false };
    (this.listeners[type] ?? []).forEach((fn) => fn({ key, preventDefault: () => (res.prevented = true) }));
    return res;
  }
  querySelector(sel: string): FakeEl | null {
    const hit = this.children[sel];
    return Array.isArray(hit) ? (hit[0] ?? null) : (hit ?? null);
  }
  querySelectorAll(sel: string): FakeEl[] {
    const hit = this.children[sel];
    return Array.isArray(hit) ? hit : hit ? [hit] : [];
  }
}

const ITEMS = [
  { q: 'What is CompHub?', a: 'A hub.' },
  { q: 'How do I join?', a: 'Discord.' },
  { q: 'Where can I watch?', a: 'Twitch.' },
];

function scene(opts: { items?: typeof ITEMS; withTabs?: boolean } = {}) {
  const items = opts.items ?? ITEMS;
  const tabs = items.map((_, i) => new FakeEl({ id: `faq-tab-${i}` }));
  const tablist = new FakeEl({ children: { '[data-faq-tab]': opts.withTabs === false ? [] : tabs } });
  const qText = new FakeEl();
  const aText = new FakeEl();
  const qBubble = new FakeEl();
  const aBubble = new FakeEl();
  const chibi = new FakeEl();
  const talk = new FakeEl();
  const stage = new FakeEl();
  const listItems = items.map(
    (it) =>
      new FakeEl({
        children: { '[data-faq-item-q]': new FakeEl({ text: ` ${it.q} ` }), '[data-faq-item-a]': new FakeEl({ text: it.a }) },
      }),
  );
  const root = new FakeEl({
    children: {
      '[data-faq-tabs]': tablist,
      '[data-faq-talk]': talk,
      '[data-faq-q-text]': qText,
      '[data-faq-a-text]': aText,
      '[data-faq-bubble="q"]': qBubble,
      '[data-faq-bubble="a"]': aBubble,
      '[data-faq-chibi]': chibi,
      '[data-faq-stage]': stage,
      '[data-faq-item]': listItems,
    },
  });
  return { root, tabs, tablist, talk, qText, aText, qBubble, aBubble, chibi, stage };
}

const mount = (root: FakeEl): boolean => mountFaqDialog(root as unknown as HTMLElement);

beforeEach(() => {
  motion.animate.mockClear();
  motion.inView.mockReset();
  motion.inView.mockReturnValue(vi.fn());
});

describe('nextTabIndex', () => {
  it('moves right and left with wrap-around', () => {
    expect(nextTabIndex('ArrowRight', 0, 3)).toBe(1);
    expect(nextTabIndex('ArrowRight', 2, 3)).toBe(0);
    expect(nextTabIndex('ArrowLeft', 1, 3)).toBe(0);
    expect(nextTabIndex('ArrowLeft', 0, 3)).toBe(2);
  });
  it('jumps with Home and End', () => {
    expect(nextTabIndex('Home', 2, 3)).toBe(0);
    expect(nextTabIndex('End', 0, 3)).toBe(2);
  });
  it('ignores other keys and empty lists', () => {
    expect(nextTabIndex('Enter', 0, 3)).toBeNull();
    expect(nextTabIndex('ArrowDown', 0, 3)).toBeNull();
    expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
  });
});

describe('enterPlan', () => {
  it('pops the question from the chibi, then the answer ~250ms later with springs', () => {
    const plan = enterPlan(false);
    expect(ANSWER_DELAY_S).toBe(0.25);
    expect(plan.question.options).toMatchObject({ type: 'spring' });
    expect(plan.question.options.delay).toBeUndefined();
    expect(plan.answer.options).toMatchObject({ type: 'spring', delay: ANSWER_DELAY_S });
    expect(plan.question.keyframes).toMatchObject({ opacity: [0, 1], scale: [0.6, 1] });
    expect(plan.chibi?.keyframes).toEqual({ y: [0, -12, 0] });
  });
  it('fades only under reduced motion: no transforms and no chibi hop', () => {
    const plan = enterPlan(true);
    expect(plan.question.keyframes).toEqual({ opacity: [0, 1] });
    expect(plan.answer.keyframes).toEqual({ opacity: [0, 1] });
    expect(plan.answer.options.delay).toBe(ANSWER_DELAY_S);
    expect(plan.chibi).toBeNull();
  });
});

describe('createFaqController', () => {
  const fakeView = (count = 3): FaqView & { calls: string[] } => {
    const calls: string[] = [];
    return {
      calls,
      count,
      show: (i) => calls.push(`show:${i}`),
      focusTab: (i) => calls.push(`focus:${i}`),
      play: () => calls.push('play'),
    };
  };

  it('shows and plays a new selection, and does nothing for the current one', () => {
    const view = fakeView();
    const c = createFaqController(view, () => false);
    c.select(1);
    c.select(1);
    expect(view.calls).toEqual(['show:1', 'play']);
    expect(c.current()).toBe(1);
  });
  it('can select without animating (first render) and ignores out-of-range indexes', () => {
    const view = fakeView();
    const c = createFaqController(view, () => false);
    c.select(0, { animate: false });
    c.select(9);
    c.select(-1);
    expect(view.calls).toEqual(['show:0']);
  });
  it('moves the selection and focus with the arrow keys', () => {
    const view = fakeView();
    const c = createFaqController(view, () => true);
    c.select(0, { animate: false });
    expect(c.handleKey('ArrowLeft', 0)).toBe(true);
    expect(c.current()).toBe(2);
    expect(view.calls).toEqual(['show:0', 'show:2', 'focus:2', 'play']);
    expect(c.handleKey('Tab', 2)).toBe(false);
  });
});

describe('readItems', () => {
  it('reads trimmed pairs and drops incomplete ones', () => {
    const { root } = scene({ items: [...ITEMS, { q: 'Empty?', a: '' }] });
    expect(readItems(root as unknown as ParentNode)).toEqual(ITEMS);
  });
});

describe('mountFaqDialog', () => {
  it('upgrades the scene: tabs and talk visible, first question in the bubbles, list hidden by the ready flag', () => {
    const s = scene();
    expect(mount(s.root)).toBe(true);
    expect(s.tablist.hidden).toBe(false);
    expect(s.talk.hidden).toBe(false);
    expect('faqReady' in s.root.dataset).toBe(true);
    expect(s.qText.textContent).toBe(ITEMS[0]?.q);
    expect(s.aText.textContent).toBe(ITEMS[0]?.a);
    expect(s.tabs[0]?.attrs['aria-selected']).toBe('true');
    expect(s.tabs[1]?.attrs['aria-selected']).toBe('false');
    expect(s.tabs[1]?.tabIndex).toBe(-1);
    expect(s.talk.attrs['aria-labelledby']).toBe('faq-tab-0');
  });

  it('hides the bubbles until the stage is in view, then plays the entrance once', () => {
    const s = scene();
    mount(s.root);
    expect(s.qBubble.style.props.opacity).toBe('0');
    expect(motion.inView).toHaveBeenCalledWith(s.stage, expect.any(Function), { amount: 0.35 });
    const onView = motion.inView.mock.calls[0]?.[1] as () => void;
    onView();
    onView();
    expect(motion.animate).toHaveBeenCalledTimes(3); // question, answer, chibi
  });

  it('a click says the new question and answer, stops the intro and restores the bubbles', () => {
    const s = scene();
    const stopView = vi.fn();
    motion.inView.mockReturnValue(stopView);
    mount(s.root);
    s.tabs[2]?.fire('click');
    expect(stopView).toHaveBeenCalled();
    expect(s.qBubble.style.props.opacity).toBeUndefined();
    expect(s.qText.textContent).toBe(ITEMS[2]?.q);
    expect(s.aText.textContent).toBe(ITEMS[2]?.a);
    expect(s.talk.attrs['aria-labelledby']).toBe('faq-tab-2');
    expect(motion.animate).toHaveBeenCalledWith(s.qBubble, expect.anything(), expect.anything());
    expect(motion.animate).toHaveBeenCalledWith(s.aBubble, expect.anything(), expect.anything());
  });

  it('interrupts the running entrance when another question is picked', () => {
    const s = scene();
    const stops: ReturnType<typeof vi.fn>[] = [];
    motion.animate.mockImplementation(() => {
      const stop = vi.fn();
      stops.push(stop);
      return { stop };
    });
    mount(s.root);
    s.tabs[1]?.fire('click');
    s.tabs[2]?.fire('click');
    expect(stops.slice(0, 3).every((stop) => stop.mock.calls.length === 1)).toBe(true);
  });

  it('arrow keys move focus and selection and prevent scrolling; other keys pass through', () => {
    const s = scene();
    mount(s.root);
    expect(s.tabs[0]?.fire('keydown', 'ArrowRight').prevented).toBe(true);
    expect(s.tabs[1]?.focus).toHaveBeenCalled();
    expect(s.tabs[1]?.attrs['aria-selected']).toBe('true');
    expect(s.tabs[1]?.fire('keydown', 'a').prevented).toBe(false);
  });

  it('leaves the readable list alone when the markup is incomplete', () => {
    const s = scene({ withTabs: false });
    expect(mount(s.root)).toBe(false);
    expect(s.tablist.hidden).toBe(true);
    expect(mount(new FakeEl())).toBe(false);
  });

  it('initFaqDialogs mounts every scene in the document', () => {
    const a = scene();
    const b = scene({ withTabs: false });
    const doc = { querySelectorAll: () => [a.root, b.root] } as unknown as Document;
    expect(initFaqDialogs(doc)).toBe(1);
  });
});
