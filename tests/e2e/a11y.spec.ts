import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

async function open(page: Page, size: { width: number; height: number }, opts: { reduced?: boolean; seen?: boolean } = {}) {
  if (opts.seen !== false) await page.addInitScript(() => sessionStorage.setItem('comphub:intro-seen', '1'));
  await page.setViewportSize(size);
  await page.emulateMedia({ reducedMotion: opts.reduced === false ? 'no-preference' : 'reduce' });
  await page.goto('/');
  await page.waitForSelector('[data-hero]');
}

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 375, height: 812 };

/** WCAG relative luminance of an sRGB pixel. */
function luminance(r: number, g: number, b: number): number {
  const c = (v: number): number => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
}

test.describe('skip link and main landmark (A1)', () => {
  test('is the first focusable element, shows on focus, and moves focus to <main>', async ({ page }) => {
    await open(page, DESKTOP);
    const first = await page.evaluate(() => document.body.firstElementChild?.outerHTML ?? '');
    expect(first).toContain('class="skip-link"');
    const skip = page.locator('.skip-link');
    const hiddenBox = await skip.boundingBox();
    expect(hiddenBox !== null && hiddenBox.y + hiddenBox.height <= 0).toBe(true);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toHaveText('Skip to content');
    const shown = await skip.boundingBox();
    expect(shown !== null && shown.y >= 0 && shown.height >= 44).toBe(true);
    await expect(page.locator('main')).toHaveAttribute('id', 'main');
    await expect(page.locator('main')).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('stays legible over a bone section too (own teal pill)', async ({ page }) => {
    await open(page, DESKTOP);
    await page.keyboard.press('Tab');
    const colors = await page.locator('.skip-link').evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, fg: cs.color };
    });
    expect(colors).toEqual({ bg: 'rgb(11, 42, 51)', fg: 'rgb(236, 234, 228)' });
  });
});

test.describe('anchor offset (A7)', () => {
  test('html scroll-padding-top is 88px and a nav anchor (through Lenis) lands below the pill', async ({ page }) => {
    await open(page, DESKTOP, { reduced: false });
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop)).toBe('88px');
    // At the top the nav is a closed island; keyboard focus opens it, so the links are always reachable.
    const faq = page.locator('.nav-links a[href="#faq"]');
    await faq.focus();
    await expect(page.locator('header.nav')).toHaveAttribute('data-island', 'closed');
    await expect.poll(() => faq.evaluate((el) => getComputedStyle(el.closest('.nav-primary')!).opacity)).toBe('1');
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => page.locator('#faq').evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 6000 })
      .toBe(88);
  });
});

test.describe('hero copy during the intro (A6)', () => {
  test('Skip intro precedes the copy in DOM order and the copy is inert until it is shown', async ({ page }) => {
    await open(page, DESKTOP, { reduced: false, seen: false });
    const order = await page.evaluate(() => {
      const skip = document.querySelector('[data-hero-skip]');
      const copy = document.querySelector('[data-hero-copy]');
      return skip && copy ? skip.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING : 0;
    });
    expect(order).toBeTruthy();
    const hero = page.locator('[data-hero]');
    const copy = page.locator('[data-hero-copy]');
    if (!(await hero.evaluate((el) => el.classList.contains('is-copy')))) {
      await expect(copy).toHaveJSProperty('inert', true);
      await page.keyboard.press('Tab'); // skip link
      await page.keyboard.press('Tab');
      const focusedInCopy = await page.evaluate(() => !!document.activeElement?.closest('[data-hero-copy]'));
      expect(focusedInCopy).toBe(false);
    }
    await page.locator('[data-hero-skip]').click();
    await expect(hero).toHaveClass(/is-done/);
    await expect(copy).toHaveJSProperty('inert', false);
  });

  test('never inert without the film (reduced motion)', async ({ page }) => {
    await open(page, DESKTOP, { reduced: true, seen: false });
    await expect(page.locator('[data-hero-copy]')).toHaveJSProperty('inert', false);
  });
});

test.describe('no-JS mobile nav (A8)', () => {
  test.use({ javaScriptEnabled: false });
  test('hides the menu button and shows the links', async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto('/');
    await expect(page.locator('.nav-menu')).toBeHidden();
    for (const href of ['#what', '#tournaments', '#desk', '#maps', '#faq']) {
      await expect(page.locator(`.nav-links a[href="${href}"]`)).toBeVisible();
    }
    const box = await page.locator('.nav-links a[href="#faq"]').boundingBox();
    expect(box !== null && box.height >= 44 && box.x >= 0 && box.x + box.width <= PHONE.width).toBe(true);
  });
});

test.describe('nav pill contrast over the hero sky (A4)', () => {
  test('glass is rgba(11, 42, 51, 0.86) and link text measures >= 4.5:1 on screen', async ({ page }) => {
    await open(page, DESKTOP);
    const pill = page.locator('.nav-pill');
    // The glass is the pill's ::before (so the island can open and close without clipping the mark).
    expect(await pill.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe('rgba(11, 42, 51, 0.86)');
    expect(await pill.evaluate((el) => getComputedStyle(el, '::before').borderTopColor)).toBe('rgba(33, 186, 199, 0.62)');
    const link = page.locator('.nav-links a[href="#tournaments"]');
    await page.mouse.move(5, 890); // keep the hover pill off the link
    const shot = await link.screenshot();
    const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
    const lum: number[] = [];
    for (let i = 0; i < data.length; i += info.channels) lum.push(luminance(data[i]!, data[i + 1]!, data[i + 2]!));
    lum.sort((a, b) => a - b);
    const bg = lum[Math.floor(lum.length / 2)]!; // most pixels are glass
    const text = lum[lum.length - 1]!; // the brightest are glyph cores
    expect((text + 0.05) / (bg + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

test.describe('minimum text size (A9)', () => {
  test('hero mobile meta labels are >= 11px on a dense bar', async ({ page }) => {
    await open(page, PHONE);
    const metas = await page.locator('[data-hero-meta]').evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        return { size: Number.parseFloat(cs.fontSize), bg: cs.backgroundColor };
      }),
    );
    expect(metas.length).toBeGreaterThan(0);
    for (const m of metas) {
      expect(m.size).toBeGreaterThanOrEqual(11);
      expect(m.bg).toBe('rgba(11, 42, 51, 0.78)');
    }
  });

  test('desk screen text never renders below 11px on a phone', async ({ page }) => {
    await page.route('**/api/vods**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"blocked","vods":[]}' }));
    await open(page, PHONE);
    await page.locator('#desk').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const text = page.locator('.desk-fallback-text');
    await expect(text).toBeVisible();
    expect(await text.evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(11);
  });
});
