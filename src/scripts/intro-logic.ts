/** Pure decisions for the opening film (no DOM): unit tested in tests/unit/intro-logic.test.ts. */

export const INTRO_SEEN_KEY = 'comphub:intro-seen';
/** Film must be playing by then, else poster + end state (research: premium-craft section 3). */
export const LOAD_TIMEOUT_MS = 2500;
/** Hard ceiling for the whole intro (film is 4 s). */
export const MAX_INTRO_MS = 8000;
/** The headline starts rising over the last frames of the film. */
export const COPY_AT_SECONDS = 3.1;
/** Scrolling past this many px during the film ends it. */
export const SCROLL_SKIP_PX = 8;
export const MOBILE_QUERY = '(max-width: 820px)';

export type IntroPlan = 'play' | 'skip';
export type FinishReason = 'ended' | 'skip' | 'scroll' | 'blocked' | 'timeout' | 'error' | 'paused' | 'reduced' | 'seen';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function planIntro(input: { reducedMotion: boolean; seen: boolean }): IntroPlan {
  return input.reducedMotion || input.seen ? 'skip' : 'play';
}

export function pickSource(input: { mobile: boolean; desktop: string; mobileSrc: string }): string {
  return input.mobile && input.mobileSrc ? input.mobileSrc : input.desktop;
}

/** Storage can throw (private mode, blocked cookies): treat that as "not seen". */
export function readSeen(storage: StorageLike | null): boolean {
  try {
    return storage?.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSeen(storage: StorageLike | null): void {
  try {
    storage?.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* storage unavailable: the intro simply plays again next visit */
  }
}

/** HAVE_FUTURE_DATA (3) or better means the film can start without stalling. */
export function canStartFilm(readyState: number): boolean {
  return readyState >= 3;
}

export function shouldRiseCopy(currentTime: number): boolean {
  return currentTime >= COPY_AT_SECONDS;
}

/** The control label: skip while a film plays, replay once the end state shows. */
export function controlLabel(done: boolean): string {
  return done ? 'Replay intro' : 'Skip intro';
}
