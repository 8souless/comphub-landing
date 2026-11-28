import { expect, test, type Page } from '@playwright/test';
import { CONTENT } from '../../src/content/content';

const ITEMS = CONTENT.faq.items;

async function openFaq(page: Page, w = 1440, h = 900, reduced = true): Promise<void> {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto('/?lenis=0');
  await page.waitForSelector('[data-faq][data-faq-ready]');
  await page.locator('#faq').evaluate((el) => el.scrollIntoView({ block: 'start' }));
}

const tabs = (page: Page) => page.locator('#faq [role="tab"]');
const talk = (page: Page) => page.locator('#faq [role="tabpanel"]');

test.describe('faq dialogue', () => {
  test('keeps the section landmarks: heading, meta row and the Discord link', async ({ page }) => {
    await openFaq(page);
    await expect(page.locator('#faq')).toHaveAttribute('aria-labelledby', 'faq-title');
    await expect(page.locator('#faq-title')).toHaveText(CONTENT.faq.title);
    await expect(page.locator('#faq .sect-meta')).toBeVisible();
    await expect(page.locator(`#faq a[href="${CONTENT.faq.cta.href}"]`)).toBeVisible();
  });

  test('renders a tablist with one tab per question; the first is said and answered', async ({ page }) => {
    await openFaq(page);
    await expect(page.locator('#faq [role="tablist"]')).toBeVisible();
    await expect(tabs(page)).toHaveCount(ITEMS.length);
    await expect(tabs(page).first()).toHaveAttribute('aria-selected', 'true');
    await expect(talk(page)).toHaveAttribute('aria-live', 'polite');
    await expect(talk(page)).toContainText(ITEMS[0]!.q);
    await expect(talk(page)).toContainText(ITEMS[0]!.a);
    await expect(page.locator('#faq .faq-list')).toBeHidden();
  });

  test('clicking a question makes the chibi say it and the Operator answer it', async ({ page }) => {
    await openFaq(page, 1440, 900, false);
    await tabs(page).nth(2).click();
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs(page).first()).toHaveAttribute('aria-selected', 'false');
    await expect(talk(page)).toHaveAttribute('aria-labelledby', 'faq-tab-2');
    await expect(page.locator('[data-faq-bubble="q"]')).toContainText(ITEMS[2]!.q);
    await expect(page.locator('[data-faq-bubble="a"]')).toContainText(ITEMS[2]!.a);
    await expect.poll(() => page.locator('[data-faq-bubble="a"]').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('arrow keys, Home and End move the selection with a roving tabindex', async ({ page }) => {
    await openFaq(page);
    await tabs(page).first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs(page).nth(1)).toBeFocused();
    await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs(page).nth(1)).toHaveAttribute('tabindex', '0');
    await expect(tabs(page).first()).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('End');
    await expect(tabs(page).last()).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tabs(page).first()).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tabs(page).last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tabs(page).first()).toBeFocused();
    await expect(talk(page)).toContainText(ITEMS[0]!.a);
  });

  test('question targets are at least 44px tall', async ({ page }) => {
    await openFaq(page, 390, 844);
    const heights = await tabs(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
  });

  test('reduced motion: bubbles only fade, never move', async ({ page }) => {
    await openFaq(page, 1440, 900, true);
    await tabs(page).nth(1).click();
    const transforms = await page.evaluate(async () => {
      const seen = new Set<string>();
      const els = ['[data-faq-bubble="q"]', '[data-faq-bubble="a"]', '[data-faq-chibi]'].map((s) => document.querySelector(s)!);
      for (let i = 0; i < 12; i++) {
        els.forEach((el) => seen.add(getComputedStyle(el).transform));
        await new Promise((r) => setTimeout(r, 50));
      }
      return [...seen];
    });
    expect(transforms).toEqual(['none']);
  });

  for (const [w, h] of [
    [1440, 900],
    [1024, 900],
    [768, 1024],
    [390, 844],
    [320, 568],
  ] as const) {
    test(`no horizontal page overflow at ${w}px`, async ({ page }) => {
      await openFaq(page, w, h);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('faq without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('shows every question and answer as a readable list', async ({ page }) => {
    await page.goto('/?lenis=0');
    const list = page.locator('#faq .faq-list');
    await list.scrollIntoViewIfNeeded();
    await expect(list.locator('[data-faq-item]')).toHaveCount(ITEMS.length);
    for (const item of ITEMS) {
      await expect(list).toContainText(item.q);
      await expect(list).toContainText(item.a);
    }
    await expect(page.locator('#faq [role="tablist"]')).toBeHidden();
  });
});
