import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { I18N, LANGS, isLang } from '../src/i18n';

const SRC = join(import.meta.dirname, '..', 'src');

function astroFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return astroFiles(p);
    return p.endsWith('.astro') ? [p] : [];
  });
}

describe('i18n dictionaries', () => {
  it('ships the five launch languages', () => {
    expect(LANGS).toEqual(['en', 'it', 'fr', 'es', 'de']);
  });

  it.each(LANGS.filter((l) => l !== 'en'))('%s has exactly the English keys', (l) => {
    expect(Object.keys(I18N[l]).sort()).toEqual(Object.keys(I18N.en).sort());
  });

  it.each(LANGS)('%s has no empty strings', (l) => {
    for (const [key, value] of Object.entries(I18N[l])) expect(value.trim(), `${l}.${key}`).not.toBe('');
  });

  it('every static data-i18n key in the markup exists', () => {
    const used = new Set<string>();
    for (const file of astroFiles(SRC))
      for (const m of readFileSync(file, 'utf8').matchAll(/data-i18n="([A-Za-z0-9]+)"/g)) used.add(m[1]!);
    expect(used.size).toBeGreaterThan(20);
    for (const key of used) expect(Object.hasOwn(I18N.en, key), key).toBe(true);
  });

  it('isLang only accepts known language codes', () => {
    expect(isLang('it')).toBe(true);
    expect(isLang('pt')).toBe(false);
    expect(isLang('toString')).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});
