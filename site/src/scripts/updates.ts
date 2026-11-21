// Warzone updates: the newest official headlines from /api/live, or CONFIG.newsFallback when there are none.
// Text only; every row links to the official article. Names come from outside, so DOM is built with el().
import type { NewsItem } from '../lib/live-types';
import { CONFIG } from './config';
import { $, el } from './dom';
import { T, currentLang, markNewTabs } from './i18n';

const OFFICIAL = /^https:\/\/www\.callofduty\.com\/(blog|patchnotes)\/\d{4}\/\d{2}\/[a-z0-9-]+$/;

let news: NewsItem[] = [];

/** Only well-formed items that link to the official site. */
export function validNews(list: unknown): NewsItem[] {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (x): x is NewsItem =>
      !!x &&
      typeof x.title === 'string' &&
      x.title.trim() !== '' &&
      typeof x.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(x.date) &&
      (x.kind === 'patch' || x.kind === 'news') &&
      typeof x.url === 'string' &&
      OFFICIAL.test(x.url),
  );
}

function row(x: NewsItem): HTMLLIElement {
  const t = T(),
    li = el('li', `u-row ${x.kind}`);
  const day = new Date(`${x.date}T12:00:00Z`).toLocaleDateString(currentLang(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const time = el('time', 'u-date', day);
  time.dateTime = x.date;
  const a = el('a', 'u-link');
  a.href = x.url;
  a.target = '_blank';
  a.rel = 'noopener';
  a.append(el('span', `u-kind ${x.kind}`, x.kind === 'patch' ? t.wzPatch : t.wzNews), el('span', 'u-title', x.title));
  li.append(time, a);
  return li;
}

export function renderUpdates(): void {
  const list = news.length ? news : validNews(CONFIG.newsFallback);
  $('#uList').replaceChildren(...list.map(row));
  markNewTabs(T(), $('#updates'));
}

/** Takes the news part of an /api/live answer. */
export function takeNews(v: unknown): void {
  news = validNews(v);
  renderUpdates();
}
