// FAQ dialogue scene (src/components/FaqAct.astro). The server renders every question and answer as a readable list;
// this module upgrades it into the scene: a tablist of questions, the Mini Operator says the picked question in a
// glass bubble, the Operator answers ~250ms later in another. Motion springs for the entrance, opacity only under
// reduced motion. No inline styles in markup (CSP): Motion writes through the CSSOM.
import { animate, inView, type AnimationOptions, type DOMKeyframesDefinition } from 'motion';

/** Delay between the question bubble and the answer bubble, in seconds. */
export const ANSWER_DELAY_S = 0.25;

export interface FaqItem {
  q: string;
  a: string;
}

export interface EnterStep {
  keyframes: DOMKeyframesDefinition;
  options: AnimationOptions;
}

export interface EnterPlan {
  question: EnterStep;
  answer: EnterStep;
  /** The chibi's small hop on a new question; null under reduced motion. */
  chibi: EnterStep | null;
}

const FADE: AnimationOptions = { duration: 0.2, ease: 'easeOut' };
const POP: AnimationOptions = {
  type: 'spring',
  visualDuration: 0.42,
  bounce: 0.36,
  opacity: { duration: 0.18, ease: 'easeOut' },
};

/** The bubble entrance as data: springs that pop from each speaker, or plain fades under reduced motion. */
export function enterPlan(reduced: boolean): EnterPlan {
  if (reduced) {
    return {
      question: { keyframes: { opacity: [0, 1] }, options: FADE },
      answer: { keyframes: { opacity: [0, 1] }, options: { ...FADE, delay: ANSWER_DELAY_S } },
      chibi: null,
    };
  }
  return {
    question: { keyframes: { opacity: [0, 1], scale: [0.6, 1], x: [-16, 0], y: [12, 0] }, options: POP },
    answer: {
      keyframes: { opacity: [0, 1], scale: [0.7, 1], x: [16, 0], y: [12, 0] },
      options: { ...POP, delay: ANSWER_DELAY_S },
    },
    chibi: { keyframes: { y: [0, -12, 0] }, options: { duration: 0.44, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] } },
  };
}

/** Roving-tabindex target for a key on tab `current` of `count`; null when the key is not a tablist key. */
export function nextTabIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  const last = count - 1;
  switch (key) {
    case 'ArrowRight':
      return current >= last ? 0 : current + 1;
    case 'ArrowLeft':
      return current <= 0 ? last : current - 1;
    case 'Home':
      return 0;
    case 'End':
      return last;
    default:
      return null;
  }
}

/** What the controller needs from the page; the DOM binding below implements it, tests use a fake. */
export interface FaqView {
  readonly count: number;
  /** Marks tab `index` selected and puts its question and answer in the bubbles. */
  show(index: number): void;
  focusTab(index: number): void;
  /** Plays the bubble entrance; a new call interrupts the previous one. */
  play(plan: EnterPlan): void;
}

export interface FaqController {
  select(index: number, opts?: { focus?: boolean; animate?: boolean }): void;
  /** Handles a key on tab `from`; returns true when the key moved the selection (caller prevents default). */
  handleKey(key: string, from: number): boolean;
  current(): number;
}

export function createFaqController(view: FaqView, isReduced: () => boolean): FaqController {
  let currentIndex = -1;
  const select: FaqController['select'] = (index, opts = {}) => {
    if (index < 0 || index >= view.count) return;
    const changed = index !== currentIndex;
    currentIndex = index;
    if (changed) view.show(index);
    if (opts.focus) view.focusTab(index);
    if (changed && opts.animate !== false) view.play(enterPlan(isReduced()));
  };
  return {
    select,
    handleKey(key, from) {
      const target = nextTabIndex(key, from, view.count);
      if (target === null) return false;
      select(target, { focus: true });
      return true;
    },
    current: () => currentIndex,
  };
}

/** Reads the server-rendered Q/A list (trimmed text, empty pairs dropped). */
export function readItems(root: ParentNode): FaqItem[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-faq-item]'))
    .map((el) => ({
      q: el.querySelector('[data-faq-item-q]')?.textContent?.trim() ?? '',
      a: el.querySelector('[data-faq-item-a]')?.textContent?.trim() ?? '',
    }))
    .filter((item) => item.q !== '' && item.a !== '');
}

interface SceneParts {
  tabs: HTMLButtonElement[];
  tablist: HTMLElement;
  talk: HTMLElement;
  qText: HTMLElement;
  aText: HTMLElement;
  qBubble: HTMLElement;
  aBubble: HTMLElement;
  chibi: HTMLElement | null;
}

function findParts(root: HTMLElement): SceneParts | null {
  const tablist = root.querySelector<HTMLElement>('[data-faq-tabs]');
  const talk = root.querySelector<HTMLElement>('[data-faq-talk]');
  const qText = root.querySelector<HTMLElement>('[data-faq-q-text]');
  const aText = root.querySelector<HTMLElement>('[data-faq-a-text]');
  const qBubble = root.querySelector<HTMLElement>('[data-faq-bubble="q"]');
  const aBubble = root.querySelector<HTMLElement>('[data-faq-bubble="a"]');
  if (!tablist || !talk || !qText || !aText || !qBubble || !aBubble) return null;
  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[data-faq-tab]'));
  return { tabs, tablist, talk, qText, aText, qBubble, aBubble, chibi: root.querySelector('[data-faq-chibi]') };
}

function domView(parts: SceneParts, items: FaqItem[]): FaqView {
  let running: { stop(): void }[] = [];
  return {
    count: Math.min(items.length, parts.tabs.length),
    show(index) {
      parts.tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      const item = items[index];
      const tab = parts.tabs[index];
      if (!item || !tab) return;
      parts.talk.setAttribute('aria-labelledby', tab.id);
      parts.qText.textContent = item.q;
      parts.aText.textContent = item.a;
    },
    focusTab(index) {
      const tab = parts.tabs[index];
      tab?.focus();
      tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
    play(plan) {
      running.forEach((c) => c.stop());
      running = [
        animate(parts.qBubble, plan.question.keyframes, plan.question.options),
        animate(parts.aBubble, plan.answer.keyframes, plan.answer.options),
      ];
      if (plan.chibi && parts.chibi) running.push(animate(parts.chibi, plan.chibi.keyframes, plan.chibi.options));
    },
  };
}

const reducedQuery = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Hides both bubbles until the stage scrolls into view, then plays the first entrance once. Returns a cancel that
 *  also shows the bubbles again (used when the visitor picks a question first). */
function introOnView(stage: Element, parts: SceneParts, view: FaqView): () => void {
  const bubbles = [parts.qBubble, parts.aBubble];
  bubbles.forEach((b) => b.style.setProperty('opacity', '0'));
  let done = false;
  const stop = inView(
    stage,
    () => {
      if (done) return;
      done = true;
      view.play(enterPlan(reducedQuery()));
    },
    { amount: 0.35 },
  );
  return () => {
    stop();
    if (done) return;
    done = true;
    bubbles.forEach((b) => b.style.removeProperty('opacity'));
  };
}

/** Upgrades one `[data-faq]` scene. Returns false (and leaves the readable list) when the markup is incomplete. */
export function mountFaqDialog(root: HTMLElement): boolean {
  const parts = findParts(root);
  const items = readItems(root);
  if (!parts || items.length === 0 || parts.tabs.length === 0) return false;
  const view = domView(parts, items);
  const controller = createFaqController(view, reducedQuery);

  controller.select(0, { animate: false });
  parts.tablist.hidden = false;
  parts.talk.hidden = false;
  root.dataset.faqReady = '';
  const cancelIntro = introOnView(root.querySelector('[data-faq-stage]') ?? root, parts, view);

  parts.tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      cancelIntro();
      controller.select(i);
    });
    tab.addEventListener('keydown', (e) => {
      if (nextTabIndex(e.key, i, view.count) === null) return;
      e.preventDefault();
      cancelIntro();
      controller.handleKey(e.key, i);
    });
  });
  return true;
}

/** Mounts every scene on the page. */
export function initFaqDialogs(doc: Document = document): number {
  return Array.from(doc.querySelectorAll<HTMLElement>('[data-faq]')).filter(mountFaqDialog).length;
}
