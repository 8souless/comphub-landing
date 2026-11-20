// Map bands: point-of-interest images from CONFIG.maps, named in the current language.
// Images load per band, only when the scroll nears that band (primeMaps), never all 18 on first paint.
import type { Lang } from '../i18n';
import { CONFIG, type MapId } from './config';
import { $, $$, el } from './dom';

const isMapId = (v: string | undefined): v is MapId => !!v && Object.hasOwn(CONFIG.maps, v);

/** Intrinsic size of each map's images (16:9 for Hajin and Zodiac, square for Rebirth), so cards never shift. */
const IMG_SIZE: Record<MapId, readonly [number, number]> = {
  hajin: [1280, 720],
  rebirth: [900, 900],
  zodiac: [1280, 720],
};
/** How far ahead of a band (in vh of scroll) its images start loading. */
export const PRIME_AHEAD_VH = 90;

/** True when a band shown from scroll position `start` (vh) should load its images at scroll position `vh`. */
export const shouldPrime = (vh: number, start: number): boolean => vh >= start - PRIME_AHEAD_VH;

export function renderMaps(l: Lang): void {
  $$('.map[data-map]').forEach((sec) => {
    const id = sec.dataset.map;
    if (!isMapId(id)) return;
    const list = CONFIG.maps[id];
    const [w, h] = IMG_SIZE[id];
    const ul = $('.poi-strip', sec);
    if (ul.children.length !== list.length)
      ul.replaceChildren(
        ...list.map((p) => {
          const li = el('li', 'poi-card');
          const img = el('img');
          img.dataset.src = p.img;
          img.alt = '';
          img.width = w;
          img.height = h;
          img.decoding = 'async';
          if (sec.dataset.primed) img.src = p.img;
          li.append(img, el('span'));
          return li;
        }),
      );
    list.forEach((p, k) => {
      const span = ul.children[k]?.querySelector('span');
      if (span) span.textContent = p.name[l] || p.name.en;
    });
  });
}

/** Starts loading a band's images once the scroll is within PRIME_AHEAD_VH of it. Cheap enough to call every frame. */
export function primeMaps(vh: number): void {
  for (const sec of $$('.map[data-map]:not([data-primed])')) {
    if (!shouldPrime(vh, Number(sec.dataset.in))) continue;
    sec.dataset.primed = '';
    $$<HTMLImageElement>('img[data-src]', sec).forEach((img) => (img.src = img.dataset.src ?? ''));
  }
}
