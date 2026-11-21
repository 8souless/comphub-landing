// The self-opening hero: the door clip plays once on load, the CH split rides the opening doors, and the clip eases to
// rest on its last frame. #hero[data-state] goes "intro" → "open" (doors apart: lockup and metadata come up) → "rest"
// (clip settled: the Operator's cut-out fades in front of the lockup). Data Saver, a page opened scrolled down, a refused autoplay, a load error or a stalled download
// all go straight to the resting frame, so the hero always ends in the same state.
// The clip plays under prefers-reduced-motion too: it is the page's opening, runs once, lasts under 5 s (WCAG 2.2.2
// allows that) and nothing moves after it; under reduced motion only the reveal after it is toned down (CSS).
import { CONFIG } from './config';
import { $, clamp, ease } from './dom';
import { chooseEncode, type Viewing } from './film-media';

/** Clip times (s) over which the doors part; the CH halves slide apart across the same span. */
export const SPLIT = { from: 0.7, to: 2.3 } as const;
/** Over the clip's last `span` seconds playback slows to `min`, so the camera settles instead of stopping dead. */
export const REST_RATE = { span: 0.9, min: 0.35 } as const;
/** How far each CH half travels, as a fraction of the viewport width. */
const SPLIT_TRAVEL = 0.34;
/** If the clip has not started playing by then (slow network), the hero rests instead of waiting. */
const START_TIMEOUT_MS = 3500;
/** Hard cap after playback starts: a download that stalls mid-clip never leaves the hero unrevealed. */
const PLAY_GRACE_MS = 2500;

export type StartMode = 'play' | 'rest';

export interface StartConditions {
  saveData: boolean;
  /** The page opened already scrolled past the hero (reload or back navigation). */
  scrolled: boolean;
}

/** CH split progress at clip time t: 0 closed, 1 fully apart (eased). */
export function splitProgress(t: number): number {
  return ease(clamp((t - SPLIT.from) / (SPLIT.to - SPLIT.from)));
}

/** Split opacity for a progress p: solid while the halves are close, fading out over the last 30 %. */
export function splitOpacity(p: number): number {
  return 1 - clamp((p - 0.7) / 0.3);
}

/** Playback rate at clip time t: 1, easing down to REST_RATE.min over the last REST_RATE.span seconds. */
export function restRate(t: number, end: number): number {
  const left = clamp((end - t) / REST_RATE.span); // 1 far from the end → 0 at the end
  return REST_RATE.min + (1 - REST_RATE.min) * ease(left);
}

/** Whether the doors play, or the hero starts at rest. */
export function startMode(c: StartConditions): StartMode {
  return c.saveData || c.scrolled ? 'rest' : 'play';
}

/** Viewing conditions for picking the encode (navigator.connection is Chromium-only, so every field may be missing). */
function viewing(): Viewing {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return { width: innerWidth, saveData: c?.saveData, effectiveType: c?.effectiveType };
}

export function startHero(): void {
  const hero = $('#hero'),
    video = $<HTMLVideoElement>('#intro'),
    split = $('#split'),
    halfC = $('#split .c'),
    halfH = $('#split .h');
  const v = viewing();
  let resting = false;

  const rest = () => {
    if (resting) return;
    resting = true;
    if (!video.ended) {
      video.pause();
      video.removeAttribute('src');
      video.load(); // stop any download still in flight
    }
    split.hidden = true;
    hero.dataset.state = 'rest';
  };

  const mode = startMode({
    saveData: v.saveData === true,
    scrolled: scrollY > innerHeight * 0.5,
  });
  if (mode === 'rest') {
    rest();
    return;
  }

  const placeSplit = (t: number) => {
    const p = splitProgress(t),
      off = p * innerWidth * SPLIT_TRAVEL;
    halfC.style.transform = `translate(${-off}px, -50%)`;
    halfH.style.transform = `translate(${off}px, -50%)`;
    split.style.opacity = String(splitOpacity(p));
  };
  const end = CONFIG.intro.end;
  const follow = () => {
    const t = video.currentTime;
    placeSplit(t);
    // Once the doors are apart the title and actions come up, so the hero reads within ~3 s; the clip keeps settling.
    if (t >= SPLIT.to && hero.dataset.state === 'intro') hero.dataset.state = 'open';
    const rate = restRate(t, video.duration || end);
    if (Math.abs(video.playbackRate - rate) > 0.02) video.playbackRate = rate;
  };
  const tick = () => {
    if (resting) return;
    follow();
    requestAnimationFrame(tick);
  };

  // timeupdate keeps the split and the slow-down going (coarsely) where animation frames are throttled.
  video.addEventListener('timeupdate', () => {
    if (!resting) follow();
  });
  video.addEventListener('ended', rest, { once: true });
  video.addEventListener('error', rest, { once: true });
  video.src = CONFIG.intro.video[chooseEncode(v)];
  video
    .play()
    .then(() => {
      requestAnimationFrame(tick);
      // the slow-down stretches the tail to about end + span seconds of wall time
      setTimeout(rest, (end + REST_RATE.span) * 1000 + PLAY_GRACE_MS);
    })
    .catch(rest); // autoplay refused (Low Power Mode, browser policy): show the resting frame
  setTimeout(() => {
    if (video.currentTime === 0) rest();
  }, START_TIMEOUT_MS);
}
