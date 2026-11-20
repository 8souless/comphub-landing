// Language: picks the page language, swaps every [data-i18n] text, remembers the choice.
import { I18N, isLang, type Dict, type Lang } from '../i18n';
import { CONFIG } from './config';
import { $, $$, el } from './dom';

const STORAGE_KEY = 'lang';

export const currentLang = (): string => document.documentElement.lang;

/** Dictionary for the current page language (English fallback). */
export const T = (): Dict => {
  const l = currentLang();
  return isLang(l) ? I18N[l] : I18N.en;
};

/** Stored choice, else the first supported browser language, else English. */
export function pickLang(): Lang {
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    if (isLang(s)) return s;
  } catch {
    // storage blocked (private mode, sandbox): fall through to the browser language
  }
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const k = l.slice(0, 2).toLowerCase();
    if (isLang(k)) return k;
  }
  return 'en';
}

export function rememberLang(l: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, l);
  } catch {
    // storage blocked: the choice simply isn't remembered
  }
}

/** Sets a <meta> tag's content, found by name or property. */
function setMeta(selector: string, content: string): void {
  document.querySelector<HTMLMetaElement>(`meta[${selector}]`)?.setAttribute('content', content);
}

/** Title, description and Open Graph tags in the page language. */
function applyMeta(t: Dict): void {
  document.title = t.metaTitle;
  setMeta('name="description"', t.metaDesc);
  setMeta('property="og:title"', t.metaTitle);
  setMeta('property="og:description"', t.ogDesc);
}

/** Gives every link that opens a new tab a hidden "(opens in a new tab)" in the page language. Safe to call again. */
export function markNewTabs(t: Dict = T(), root: ParentNode = document): void {
  $$<HTMLAnchorElement>('a[target="_blank"]', root).forEach((a) => {
    const cue = a.querySelector('.sr[data-newtab]') ?? a.appendChild(el('span', 'sr'));
    cue.setAttribute('data-newtab', '');
    cue.textContent = ` ${t.newTab}`;
  });
}

/** Sets <html lang>, the meta tags, every [data-i18n] element, the new-tab cues and the language select. */
export function applyTexts(l: Lang): void {
  const t = I18N[l];
  document.documentElement.lang = l;
  applyMeta(t);
  $$('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (key && Object.hasOwn(t, key)) node.textContent = t[key as keyof Dict];
  });
  if (!CONFIG.discord)
    $$('[data-link="discord"]').forEach((a) => {
      const face = a.querySelector('.face') || a;
      face.textContent = t.soon;
    });
  markNewTabs(t);
  $<HTMLSelectElement>('#langSel').value = l;
}
