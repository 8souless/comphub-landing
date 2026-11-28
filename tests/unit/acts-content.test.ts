import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { content } from '../../src/content/content';
import { MAP_WIDTHS, mapImage } from '../../src/content/maps';

const pub = resolve(__dirname, '../../public');

describe('maps content', () => {
  it('points every hero and POI at images that exist in every width', () => {
    for (const m of content.en.maps.items) {
      const w = MAP_WIDTHS[m.view];
      for (const width of w.hero) expect(existsSync(resolve(pub, `.${mapImage(m.media, m.hero.slug, width)}`))).toBe(true);
      for (const p of m.pois) {
        for (const width of w.poi) expect(existsSync(resolve(pub, `.${mapImage(m.media, p.slug, width)}`))).toBe(true);
      }
    }
  });

  it('gives every map an intro, three tags, sourced voices and described POIs', () => {
    for (const m of content.en.maps.items) {
      expect(m.intro.length).toBeGreaterThan(80);
      expect(m.tags).toHaveLength(3);
      expect(m.voices.length).toBeGreaterThan(0);
      m.voices.forEach((v) => expect(v.source.href).toMatch(/^https:\/\//));
      m.pois.forEach((p) => expect(p.alt.length).toBeGreaterThan(10));
    }
  });
});
