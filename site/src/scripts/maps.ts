// Map bands: point-of-interest images from CONFIG.maps, named in the current language.
import type { Lang } from '../i18n';
import { CONFIG, type MapId } from './config';
import { $, $$, el } from './dom';

const isMapId = (v: string | undefined): v is MapId => !!v && Object.hasOwn(CONFIG.maps, v);

export function renderMaps(l: Lang): void {
  $$('.map[data-map]').forEach((sec) => {
    const id = sec.dataset.map;
    const list = isMapId(id) ? CONFIG.maps[id] : [];
    const ul = $('.poi-strip', sec);
    if (ul.children.length !== list.length)
      ul.replaceChildren(
        ...list.map((p) => {
          const li = el('li', 'poi-card');
          const img = el('img');
          img.src = p.img;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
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
