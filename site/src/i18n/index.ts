import { en } from './en';
import { it } from './it';
import { fr } from './fr';
import { es } from './es';
import { de } from './de';
import type { Dict } from './en';

export type { Dict, DictKey } from './en';

/** All page copy, in the five launch languages. Picked from the browser language, English fallback. */
export const I18N = { en, it, fr, es, de } as const satisfies Record<string, Dict>;

export type Lang = keyof typeof I18N;
export const LANGS = Object.keys(I18N) as Lang[];

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && Object.hasOwn(I18N, v);
