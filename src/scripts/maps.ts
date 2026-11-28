/**
 * Maps section behaviour (MapsAct.astro): an ARIA tablist that swaps the map panel and the full-bleed ground image,
 * and a horizontal strip of points of interest stepped by the arrow buttons (native scroll-snap does the rest).
 * Pure helpers are unit tested in tests/unit/maps-script.test.ts.
 */

/** Pure: the tab a key moves to from `index` of `count` (wraps), or undefined for keys the tablist ignores. */
export function tabKeyTarget(key: string, index: number, count: number): number | undefined {
  if (count <= 0) return undefined;
  const last = count - 1;
  const moves: Record<string, number> = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  };
  return moves[key];
}

/** Pure: how far one step of the strip scrolls: one card plus the gap, at least 1px. */
export function stripStep(cardWidth: number, gap: number): number {
  return Math.max(1, Math.round(cardWidth + gap));
}

function wireTabs(root: HTMLElement): void {
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-map-tab]'));
  const panels = Array.from(root.querySelectorAll<HTMLElement>('[data-map-panel]'));
  const grounds = Array.from(root.querySelectorAll<HTMLImageElement>('[data-map-ground]'));
  const select = (index: number, focus: boolean): void => {
    const id = tabs[index]?.dataset.mapTab;
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = panels[i];
      if (panel) panel.hidden = !on;
    });
    grounds.forEach((g) => g.classList.toggle('is-on', g.dataset.mapGround === id));
    if (focus) tabs[index]?.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i, false));
    tab.addEventListener('keydown', (e) => {
      const target = tabKeyTarget(e.key, i, tabs.length);
      if (target === undefined) return;
      e.preventDefault();
      select(target, true);
    });
  });
}

function wireStrips(root: HTMLElement, win: Window): void {
  const reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll<HTMLElement>('[data-map-panel]').forEach((panel) => {
    const strip = panel.querySelector<HTMLElement>('[data-poi-strip]');
    if (!strip) return;
    panel.querySelectorAll<HTMLButtonElement>('[data-poi-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = strip.querySelector<HTMLElement>('.poi');
        const gap = parseFloat(win.getComputedStyle(strip).columnGap) || 0;
        const dir = Number(btn.dataset.poiStep) < 0 ? -1 : 1;
        strip.scrollBy({ left: dir * stripStep(card?.offsetWidth ?? 0, gap), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  });
}

/** Images in hidden panels stay lazy forever; promote them once the section is near so a tab switch is instant. */
function warmImages(root: HTMLElement, win: Window): void {
  const warm = (): void =>
    root.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
      img.loading = 'eager';
    });
  if (!('IntersectionObserver' in win)) return warm();
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      warm();
      io.disconnect();
    },
    { rootMargin: '1200px 0px' },
  );
  io.observe(root);
}

export function initMaps(doc: Document, win: Window = window): void {
  const root = doc.querySelector<HTMLElement>('[data-maps]');
  if (!root) return;
  wireTabs(root);
  wireStrips(root, win);
  warmImages(root, win);
}
