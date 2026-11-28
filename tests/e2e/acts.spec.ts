import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './helpers/errors';

const ACTS = ['what', 'tournaments', 'desk', 'maps', 'faq', 'partners'] as const;
/** Acts that have a link in the top nav. */
const NAV_ACTS = ['what', 'tournaments', 'desk', 'maps', 'faq'] as const;
const WIDTHS: [number, number][] = [
  [1440, 810],
  [768, 1024],
  [390, 844],
  [320, 568],
];
const URL_PLAIN = '/?lenis=0';

async function open(page: Page, w = 1440, h = 810, reduced = true): Promise<void> {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto(URL_PLAIN);
  await page.waitForSelector('[data-hero]');
  await page.evaluate(() => document.fonts.ready);
}

/** The page is always in document-scroll mode now; kept as a named step for readability. */
async function release(page: Page): Promise<void> {
  const scrolls = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight * 2);
  expect(scrolls, 'document scrolls').toBe(true);
}

async function scrollToAct(page: Page, id: string): Promise<void> {
  await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: 'start' }));
}

test.describe('anchors and footer', () => {
  for (const act of NAV_ACTS) {
    test(`nav anchor #${act} reaches the act`, async ({ page }) => {
      await open(page);
      await page.locator(`.nav-links a[href="#${act}"]`).click();
      await expect
        .poll(() => page.locator(`#${act}`).evaluate((el) => Math.abs(el.getBoundingClientRect().top)), {
          timeout: 8000,
        })
        .toBeLessThan(160);
      await expect(page.locator(`#${act}`)).toBeInViewport();
    });
  }

  test('nav link marks the act in view with aria-current', async ({ page }) => {
    await open(page);
    await scrollToAct(page, 'faq');
    await expect(page.locator('.nav-links a[href="#faq"]')).toHaveAttribute('aria-current', 'true', {
      timeout: 5000,
    });
  });

  test('footer is reachable at the end of the document', async ({ page }) => {
    await open(page);
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await expect(page.locator('.site-footer')).toBeInViewport();
  });
});

test.describe('one primary per viewport', () => {
  const bg = (page: Page): Promise<string> =>
    page.locator('.nav-actions .nav-cta').evaluate((el) => getComputedStyle(el).backgroundColor);

  test('nav CTA is outline over the hero and fills with the accent once scrolled', async ({ page }) => {
    await open(page);
    expect(await bg(page)).toBe('rgba(0, 0, 0, 0)');
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect.poll(() => bg(page)).not.toBe('rgba(0, 0, 0, 0)');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => bg(page)).toBe('rgba(0, 0, 0, 0)');
  });

  test('nav CTA yields to the closing CTA so one primary shows', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect.poll(() => bg(page)).not.toBe('rgba(0, 0, 0, 0)');
    await scrollToAct(page, 'join');
    await expect.poll(() => bg(page)).toBe('rgba(0, 0, 0, 0)');
  });
});

test.describe('maps tablist', () => {
  test('arrow keys, Home and End move selection, focus and panel', async ({ page }) => {
    await open(page);
    await release(page);
    await scrollToAct(page, 'maps');
    const tabs = page.locator('[data-map-tab]');
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);
    await tabs.first().focus();
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute('tabindex', '0');
    await expect(tabs.first()).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('[data-map-panel]:not([hidden])')).toHaveCount(1);
    await expect(page.locator('[data-map-panel]').nth(1)).toBeVisible();
    await page.keyboard.press('End');
    await expect(tabs.nth(count - 1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight'); // wraps
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft'); // wraps back
    await expect(tabs.nth(count - 1)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tabs.first()).toBeFocused();
  });
});

// The FAQ dialogue scene has its own spec: tests/e2e/faq.spec.ts.

test.describe('no horizontal overflow', () => {
  for (const [w, h] of WIDTHS) {
    test(`${w}x${h}`, async ({ page }) => {
      await open(page, w, h);
      await release(page);
      for (const act of ACTS) {
        await scrollToAct(page, act);
        const over = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth - window.innerWidth,
          body: document.body.scrollWidth - window.innerWidth,
        }));
        expect(over.doc, `${act} documentElement`).toBeLessThanOrEqual(0);
        expect(over.body, `${act} body`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe('reduced motion', () => {
  test('every act and reveal is visible without scrolling effects', async ({ page }) => {
    await open(page);
    await release(page);
    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
        .filter((el) => getComputedStyle(el).opacity !== '1')
        .map((el) => el.className),
    );
    expect(hidden).toEqual([]);
    for (const act of ACTS) await expect(page.locator(`#${act}`)).toBeAttached();
    await expect(page.locator('.marquee-ctl')).toBeHidden();
    await expect(page.locator('[data-hero]')).toHaveClass(/is-done/);
  });
});

test.describe('v3 palette', () => {
  test('lime renders only inside TLS partner scopes', async ({ page }) => {
    await open(page);
    const offenders = await page.evaluate(() => {
      const LIME = 'rgb(200, 243, 29)';
      const scopes = ['#what', '#maps', '#faq', '#partners', '#join', '#footer'];
      const hits: string[] = [];
      for (const sel of scopes) {
        document.querySelectorAll<HTMLElement>(`${sel}, ${sel} *`).forEach((el) => {
          if (el.closest('[data-partner="tls"]')) return;
          const cs = getComputedStyle(el);
          const used = [cs.color, cs.backgroundColor, cs.borderTopColor, cs.fill].some((c) => c === LIME);
          if (used) hits.push(`${sel} ${el.tagName}.${el.className}`);
        });
      }
      return hits;
    });
    expect(offenders).toEqual([]);
  });

  test('sections alternate bone and ink grounds', async ({ page }) => {
    await open(page);
    const tones = await page.evaluate(() =>
      ['what', 'tournaments', 'maps', 'faq', 'partners', 'join', 'footer'].map((id) => document.getElementById(id)?.dataset.tone),
    );
    // The FAQ is an ink dialogue scene over its own dimmed room plate (faq.css), so it reads apart from its ink neighbours.
    expect(tones).toEqual(['bone', 'ink', 'ink', 'ink', 'ink', 'ink', 'ink']);
  });
});

test.describe('health', () => {
  test('no console or CSP errors on load and after scrolling', async ({ page }) => {
    const errors = collectErrors(page);
    await open(page, 1440, 810, false);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(800);
    expect(errors.list).toEqual([]);
  });

  test('/api/live returns JSON with a channels list (offline fallback ok)', async ({ request }) => {
    const res = await request.get('/api/live');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const body = (await res.json()) as { channels: unknown[]; tournaments: unknown };
    expect(Array.isArray(body.channels)).toBe(true);
    expect(body.tournaments).toBeDefined();
  });
});
