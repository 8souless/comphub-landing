/**
 * Opening film controller. States are classes on `.hero` (is-copy, is-done) and on <html> (intro-play), so CSS owns
 * every visual change. The film ends on the exact static end state; any failure (blocked autoplay, slow load,
 * iOS low power pause, error) falls through to poster -> end state. Never blocks scrolling.
 */
import {
  LOAD_TIMEOUT_MS,
  MAX_INTRO_MS,
  MOBILE_QUERY,
  SCROLL_SKIP_PX,
  canStartFilm,
  controlLabel,
  markSeen,
  pickSource,
  planIntro,
  readSeen,
  shouldRiseCopy,
  type FinishReason,
  type StorageLike,
} from './intro-logic';

export interface IntroDeps {
  doc: Document;
  win: Window;
  storage: StorageLike | null;
}

export interface Intro {
  finish(reason: FinishReason): void;
  replay(): void;
  isDone(): boolean;
}

interface Parts {
  root: HTMLElement;
  film: HTMLVideoElement;
  button: HTMLButtonElement;
  /** Headline + CTAs: inert (out of the tab order and the a11y tree) while the film hides them. */
  copy: HTMLElement | null;
}

function findParts(doc: Document): Parts | null {
  const root = doc.querySelector<HTMLElement>('[data-hero]');
  const film = root?.querySelector<HTMLVideoElement>('[data-hero-film]');
  const button = root?.querySelector<HTMLButtonElement>('[data-hero-skip]');
  const copy = root?.querySelector<HTMLElement>('[data-hero-copy]') ?? null;
  return root && film && button ? { root, film, button, copy } : null;
}

function filmSource(film: HTMLVideoElement, win: Window): string {
  return pickSource({
    mobile: win.matchMedia(MOBILE_QUERY).matches,
    desktop: film.dataset['srcDesktop'] ?? '',
    mobileSrc: film.dataset['srcMobile'] ?? '',
  });
}

export function initIntro(deps: IntroDeps): Intro | null {
  const { doc, win, storage } = deps;
  const parts = findParts(doc);
  if (!parts) return null;
  const { root, film, button, copy } = parts;
  const html = doc.documentElement;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let done = false;
  let cleanup: Array<() => void> = [];

  /** The copy is reachable exactly when it is shown (is-copy or is-done). */
  const showCopy = (shown: boolean): void => {
    root.classList.toggle('is-copy', shown);
    if (copy) copy.inert = !shown;
  };

  const setDone = (value: boolean): void => {
    done = value;
    button.textContent = controlLabel(value);
    root.classList.toggle('is-done', value);
    showCopy(value);
  };

  const finish = (reason: FinishReason): void => {
    if (done) return;
    cleanup.forEach((fn) => fn());
    cleanup = [];
    markSeen(storage);
    setDone(true);
    film.pause();
    root.dataset['introEnd'] = reason;
  };

  const listen = <T extends Event>(target: EventTarget, type: string, fn: (e: T) => void): void => {
    target.addEventListener(type, fn as EventListener);
    cleanup.push(() => target.removeEventListener(type, fn as EventListener));
  };

  const play = (): void => {
    html.classList.add('intro-play');
    setDone(false);
    let started = false;
    film.muted = true;
    film.preload = 'auto';
    film.src = filmSource(film, win);
    film.currentTime = 0;
    const loadTimer = win.setTimeout(() => {
      if (!started || !canStartFilm(film.readyState)) finish('timeout');
    }, LOAD_TIMEOUT_MS);
    const maxTimer = win.setTimeout(() => finish('timeout'), MAX_INTRO_MS);
    cleanup.push(() => {
      win.clearTimeout(loadTimer);
      win.clearTimeout(maxTimer);
    });
    listen(film, 'playing', () => {
      started = true;
      win.clearTimeout(loadTimer);
    });
    listen(film, 'timeupdate', () => {
      if (shouldRiseCopy(film.currentTime)) showCopy(true);
    });
    listen(film, 'ended', () => finish('ended'));
    listen(film, 'error', () => finish('error'));
    listen(film, 'pause', () => finish('paused')); // iOS low power mode pauses autoplay
    listen(win, 'scroll', () => {
      if (win.scrollY > SCROLL_SKIP_PX) finish('scroll');
    });
    listen<KeyboardEvent>(doc, 'keydown', (e) => {
      if (e.key === 'Escape') finish('skip');
    });
    film.play().catch(() => finish('blocked'));
  };

  const replay = (): void => {
    if (reduced || !done) return;
    win.scrollTo(0, 0);
    play();
  };

  button.addEventListener('click', () => (done ? replay() : finish('skip')));

  if (planIntro({ reducedMotion: reduced, seen: readSeen(storage) }) === 'skip') {
    setDone(true);
  } else {
    play();
  }
  return { finish, replay, isDone: () => done };
}

if (typeof document !== 'undefined') {
  let storage: Storage | null = null;
  try {
    storage = window.sessionStorage;
  } catch {
    storage = null;
  }
  initIntro({ doc: document, win: window, storage });
}
