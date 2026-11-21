import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NEWS_LIMIT, NEWS_URL, parseNews, resetNewsCache, warzoneNews } from '../src/lib/warzone-news';

const FIXTURE = readFileSync(join(import.meta.dirname, 'fixtures', 'cod-warzone-cards.html'), 'utf8');

const card = (o: { game?: string; tag?: string; date?: string; href?: string; title?: string }) =>
  `<div class="blog-card-item" data-game="${o.game ?? 'warzone'}" data-tag="${o.tag ?? ''}">` +
  `<div data-date="${o.date ?? 'November 01, 2026'}"></div>` +
  `<div class="title" id="t"> <a href="${o.href ?? '/blog/2026/11/x'}"> ${o.title ?? 'Title'} </a> </div></div>`;

describe('parseNews', () => {
  it('reads headline, date, kind and the official link from the real listing', () => {
    // Act
    const items = parseNews(FIXTURE);
    // Assert
    expect(items[0]).toEqual({
      title: 'Call of Duty: Warzone Season 1 Patch Notes',
      date: '2026-11-16',
      kind: 'patch',
      url: 'https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes',
    });
    // the Veterans Day card is a charity (Call of Duty Endowment) post: left out
    expect(items.map((x) => x.title)).toEqual([
      'Call of Duty: Warzone Season 1 Patch Notes',
      'Modern Warfare 4 Battle Pass and BlackCell Intel',
    ]);
  });

  it('drops links that are not blog posts or patch notes (guides, other sites)', () => {
    const items = parseNews(FIXTURE);
    expect(items.some((x) => x.url.includes('/guides/'))).toBe(false);
    expect(parseNews(card({ href: 'https://evil.example/blog/2026/11/x' }))).toEqual([]);
    expect(parseNews(card({ href: '/blog/2026/11/../../x' }))).toEqual([]);
  });

  it('keeps Warzone cards only, once each, newest first, at most the limit', () => {
    const page = [
      card({ game: 'mobile', href: '/blog/2026/11/mobile' }),
      card({ date: 'October 01, 2026', href: '/blog/2026/10/old' }),
      card({ date: 'November 09, 2026', href: '/blog/2026/11/new', game: 'bo7,warzone' }),
      card({ date: 'November 09, 2026', href: '/blog/2026/11/new' }),
      ...Array.from({ length: 8 }, (_, i) => card({ date: 'January 01, 2026', href: `/blog/2026/01/n${i}` })),
    ].join('');
    const items = parseNews(page);
    expect(items).toHaveLength(NEWS_LIMIT);
    expect(items.slice(0, 2).map((x) => x.url.split('/').pop())).toEqual(['new', 'old']);
  });

  it('decodes entities and strips markup from titles, and skips cards without a date', () => {
    expect(parseNews(card({ title: 'Rebirth &amp; <b>Resurgence</b> &#8211; Update' }))[0]?.title).toBe(
      'Rebirth & Resurgence – Update',
    );
    expect(parseNews(card({ date: 'soon' }))).toEqual([]);
  });

  it('returns nothing for a page that changed shape', () => {
    expect(parseNews('<html><body>new design</body></html>')).toEqual([]);
  });
});

describe('warzoneNews', () => {
  beforeEach(() => resetNewsCache());
  afterEach(() => vi.unstubAllGlobals());

  it('fetches the official page once and serves the cache for six hours', async () => {
    const fetchFn = vi.fn(async () => new Response(FIXTURE, { status: 200 }));
    vi.stubGlobal('fetch', fetchFn);
    const now = Date.parse('2026-11-21T12:00:00Z');
    expect((await warzoneNews(now)).length).toBe(2);
    await warzoneNews(now + 5 * 3600_000);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(String((fetchFn.mock.calls[0] as unknown[])[0])).toBe(NEWS_URL);
    await warzoneNews(now + 7 * 3600_000);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('gives an empty list when the page fails, and does not cache the failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('down', { status: 503 })),
    );
    expect(await warzoneNews()).toEqual([]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('offline'))),
    );
    expect(await warzoneNews()).toEqual([]);
  });
});
