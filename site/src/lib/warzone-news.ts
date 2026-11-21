// Server side: the newest official Warzone headlines, from the Warzone page of the official Call of Duty blog.
// There is no feed, so the listing's cards are read (robots.txt allows it). Only headline, date, kind and the link to
// the official article are kept; nothing else from the page is shown. Every field is untrusted and validated.
import type { NewsItem, NewsKind } from './live-types';

export const NEWS_URL = 'https://www.callofduty.com/blog/warzone';
const ORIGIN = 'https://www.callofduty.com';
const TIMEOUT = 5000;
const CACHE_MS = 6 * 3600_000; // the listing is ~1 MB: read it at most every six hours per server instance
export const NEWS_LIMIT = 6;
const ARTICLE = /^\/(blog|patchnotes)\/\d{4}\/\d{2}\/[a-z0-9-]+$/;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s: string): string =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });

const clean = (s: string, max: number): string | null =>
  decode(s.replace(/<[^>]*>/g, ' '))
    .replace(/�/g, '–') // the listing's en dashes sometimes arrive mangled
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max) || null;

/** Reads the listing's cards: one item per article, newest first, Warzone cards only, unsafe ones dropped. */
export function parseNews(page: string): NewsItem[] {
  const seen = new Set<string>();
  const items: NewsItem[] = [];
  for (const card of page.split(/<div class="blog-card-item[^"]*"/).slice(1)) {
    const games = (/^\s*data-game="([^"]*)"/.exec(card)?.[1] ?? '').split(',');
    // Warzone posts only; "code" marks Call of Duty Endowment (charity) posts, which are not game updates.
    if (!games.includes('warzone') || games.includes('code')) continue;
    const link = /class="title"[^>]*>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
    if (!link) continue;
    const path = link[1]!.replace(ORIGIN, '');
    if (!ARTICLE.test(path) || seen.has(path)) continue;
    const title = clean(link[2]!, 140);
    const when = Date.parse(/data-date="([^"]+)"/.exec(card)?.[1] ?? '');
    if (!title || !Number.isFinite(when)) continue;
    const tags = /data-tag="([^"]*)"/.exec(card)?.[1] ?? '';
    const kind: NewsKind =
      path.startsWith('/patchnotes/') || tags.split(',').includes('patch-notes') ? 'patch' : 'news';
    seen.add(path);
    items.push({ title, date: new Date(when).toISOString().slice(0, 10), kind, url: ORIGIN + path });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, NEWS_LIMIT);
}

let cache: { at: number; items: NewsItem[] } | null = null;

/** Test hook: forget the cached listing. */
export function resetNewsCache(): void {
  cache = null;
}

/** The newest Warzone items, from cache when fresh; [] when the page cannot be read or parsed. */
export async function warzoneNews(now = Date.now()): Promise<NewsItem[]> {
  if (cache && now - cache.at < CACHE_MS) return cache.items;
  try {
    const r = await fetch(NEWS_URL, {
      headers: { accept: 'text/html' },
      signal: AbortSignal.timeout(TIMEOUT),
    });
    if (!r.ok) return [];
    const items = parseNews(await r.text());
    if (items.length) cache = { at: now, items };
    return items;
  } catch {
    return [];
  }
}
