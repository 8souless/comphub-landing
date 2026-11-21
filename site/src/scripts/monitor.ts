// The desk scene: fits the 1280×720 plate to its box, projects the screen surface onto the monitor's panel, places
// the Play button on the screen, and powers the screen on when the scene comes into view.
import { CONFIG } from './config';
import { $ } from './dom';
import { playsInside } from './live-screen';
import { homography, matrix3d, project, quadWidth, sceneFit } from './screen-quad';

const FRAME = { w: 1280, h: 720 } as const;
/** The screen surface in CSS px before projection: an ultrawide panel, so 16:9 pictures sit pillarboxed on it. */
export const SURFACE = { w: 1024, h: 480 } as const;
/** Share of the scene that must be visible before the screen powers on. */
const POWER_ON_AT = 0.35;

let inside = false;

/** Whether the player should play on the monitor at the current size. */
export const playerInside = (): boolean => inside;

export function initMonitor(): void {
  const scene = $('#scene'),
    stage = $('#stage'),
    play = $('#vodPlay'),
    stop = $('#vodStop');
  const m = homography(SURFACE.w, SURFACE.h, CONFIG.monitor.quad);
  const css = matrix3d(m);
  for (const id of ['#screenSurface', '#screenSpill']) $(id).style.transform = css;
  const [cx, cy] = project(m, SURFACE.w / 2, SURFACE.h / 2);
  const [bx, by] = CONFIG.monitor.quad[3]; // bottom left of the panel: Close sits just under it

  const layout = () => {
    const w = scene.clientWidth,
      h = scene.clientHeight;
    if (!w || !h) return;
    const fit = sceneFit(w, h, CONFIG.monitor.focus, FRAME);
    stage.style.transform = `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})`;
    play.style.left = `${fit.x + cx * fit.scale}px`;
    play.style.top = `${fit.y + cy * fit.scale}px`;
    stop.style.left = `${fit.x + bx * fit.scale}px`;
    stop.style.top = `${fit.y + by * fit.scale}px`;
    inside = playsInside(quadWidth(CONFIG.monitor.quad, fit.scale));
    scene.dataset.inside = String(inside);
  };
  new ResizeObserver(layout).observe(scene); // its first callback does the initial layout

  new IntersectionObserver(
    ([entry], io) => {
      if (!entry || entry.intersectionRatio < POWER_ON_AT) return;
      scene.classList.add('on');
      io.disconnect();
    },
    { threshold: [0, POWER_ON_AT] },
  ).observe(scene);
}
