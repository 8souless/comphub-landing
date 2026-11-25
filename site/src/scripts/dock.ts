// The top island shows once most of the hero has scrolled away, and hides again back at the top.
import { $ } from './dom';

/** Share of the hero still on screen below which the island shows. */
export const DOCK_AT = 0.35;

/** True when the island should show for the given share of the hero still in view. */
export const dockShown = (visibleShare: number): boolean => visibleShare < DOCK_AT;

export function watchDock(): void {
  const dock = $('#dock'),
    hero = $('#hero');
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry) dock.classList.toggle('on', dockShown(entry.intersectionRatio));
    },
    { threshold: [0, DOCK_AT, 1] },
  );
  io.observe(hero);
}
