import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './helpers/errors';

const SIZES: [number, number][] = [
  [1440, 900],
  [768, 1024],
  [390, 844],
];

async function open(page: Page, w: number, h: number, reduced: boolean): Promise<void> {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto('/');
  await page.waitForSelector('[data-hero]');
}

test.describe('intro film', () => {
  test('autoplays muted, shows Skip from t=0, ends on the end state, and is skipped on a repeat visit', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await open(page, 1440, 900, false);
    const skip = page.locator('[data-hero-skip]');
    await expect(skip).toBeVisible();
    await expect(skip).toHaveText('Skip intro');
    await expect(page.locator('[data-hero]')).not.toHaveClass(/is-done/);
    await expect
      .poll(() => page.locator('[data-hero-film]').evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 4000 })
      .toBeGreaterThan(0.3);
    expect(await page.locator('[data-hero-film]').evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
    await expect(page.locator('[data-hero]')).toHaveClass(/is-done/, { timeout: 9000 });
    await expect(skip).toHaveText('Replay intro');
    expect(errors.list).toEqual([]);
    await page.reload();
    await expect(page.locator('[data-hero]')).toHaveClass(/is-done/);
    await expect(page.locator('html')).not.toHaveClass(/intro-play/);
  });

  test('Skip jumps to the end state and is keyboard operable', async ({ page }) => {
    await open(page, 1440, 900, false);
    await page.locator('[data-hero-skip]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-hero]')).toHaveClass(/is-done/);
  });

  test('reduced motion shows the end state at once with no film', async ({ page }) => {
    await open(page, 1440, 900, true);
    await expect(page.locator('[data-hero]')).toHaveClass(/is-done/);
    await expect(page.locator('[data-hero-film]')).toBeHidden();
    await expect(page.locator('main h1')).toBeVisible();
  });
});

test.describe('end state', () => {
  for (const [w, h] of SIZES) {
    test(`${w}x${h}: copy, pills and word are in place with no horizontal scroll`, async ({ page }) => {
      await open(page, w, h, true);
      await expect(page.locator('main h1')).toHaveText('Warzone competition, run like a broadcast');
      await expect(page.locator('.hero-actions').getByRole('link', { name: /Join CompHub/ })).toBeVisible();
      await expect(page.locator('.hero-actions').getByRole('link', { name: /Watch live/ })).toBeVisible();
      await expect(page.locator('[data-hero-word]')).toBeAttached();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over).toBeLessThanOrEqual(0);
      const box = await page.locator('.hero-actions').boundingBox();
      expect(box && box.y + box.height <= h).toBe(true);
    });
  }

  test('nav is a centred floating pill (not full width) with five links, one CTA and one mark', async ({ page }) => {
    await open(page, 1440, 900, true);
    const pill = await page.locator('.nav-pill').boundingBox();
    expect(pill).not.toBeNull();
    if (!pill) return;
    expect(pill.width).toBeLessThan(1440 * 0.7);
    expect(pill.y).toBeGreaterThanOrEqual(10);
    expect(pill.y).toBeLessThanOrEqual(14);
    expect(Math.abs(pill.x + pill.width / 2 - 1440 / 2)).toBeLessThanOrEqual(10);
    await expect(page.locator('.nav-links a')).toHaveCount(5);
    await expect(page.locator('.nav-actions .nav-cta')).toHaveCount(1);
    await expect(page.locator('[data-mark]')).toHaveCount(1);
  });

  test('reduced motion: the mark rests in the nav slot and the hero shows no big mark', async ({ page }) => {
    await open(page, 1440, 900, true);
    const mark = await page.locator('[data-mark]').boundingBox();
    const slot = await page.locator('[data-mark-slot]').boundingBox();
    expect(mark && slot).toBeTruthy();
    if (!mark || !slot) return;
    expect(Math.abs(mark.x - slot.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(mark.y - slot.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(mark.width - slot.width)).toBeLessThanOrEqual(2);
  });

  test('live hooks are present for the live client', async ({ page }) => {
    await open(page, 1440, 900, true);
    await expect(page.locator('[data-live-open]')).toHaveCount(1);
    await expect(page.locator('[data-live]')).toHaveAttribute('role', 'status');
    await expect(page.locator('dialog#live-dialog')).toBeAttached();
  });
});

test.describe('scroll', () => {
  test('hero holds about one viewport, the word grows, then the next section arrives', async ({ page }) => {
    await open(page, 1440, 900, false);
    await page.locator('[data-hero-skip]').click();
    await page.mouse.move(700, 450);
    const wordScale = (): Promise<number> =>
      page.locator('[data-hero-word]').evaluate((el) => {
        const t = getComputedStyle(el).transform;
        return t === 'none' ? 1 : new DOMMatrix(t).a;
      });
    expect(await wordScale()).toBeCloseTo(1, 2);
    await page.mouse.wheel(0, 450);
    await expect.poll(wordScale, { timeout: 4000 }).toBeGreaterThan(1.01);
    const heroTop = await page.locator('.hero-pin').evaluate((el) => el.getBoundingClientRect().top);
    expect(heroTop, 'pinned while scrolling through the hold').toBe(0);
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 4000 }).toBeGreaterThan(1500);
    await expect(page.locator('#what')).toBeInViewport();
  });

  test('phone: native touch-friendly scroll, no horizontal overflow mid-hero', async ({ page }) => {
    await open(page, 390, 844, false);
    await page.locator('[data-hero-skip]').click();
    await page.evaluate(() => window.scrollTo(0, 300));
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over).toBeLessThanOrEqual(0);
  });
});

test.describe('floating nav and logo handoff', () => {
  const visibleMarks = (page: Page): Promise<number> =>
    page.evaluate(
      () =>
        Array.from(document.querySelectorAll<HTMLElement>('[data-mark]')).filter((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const shown = cs.visibility !== 'hidden' && Number(cs.opacity) > 0.5;
          return shown && r.width > 0 && r.bottom > 0 && r.top < innerHeight;
        }).length,
    );
  const heroRun = (page: Page): Promise<number> =>
    page.evaluate(() => {
      const hero = document.querySelector<HTMLElement>('[data-hero]');
      return hero ? hero.offsetHeight - innerHeight : 0;
    });
  const scrollAndSettle = async (page: Page, y: number): Promise<void> => {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 4000 }).toBe(Math.round(y));
    await page.waitForTimeout(300);
  };

  test('exactly one visible mark at top, mid and end of the hero; it lands inside the nav slot', async ({ page }) => {
    await open(page, 1440, 900, false);
    await page.locator('[data-hero-skip]').click();
    await expect(page.locator('[data-mark]')).toHaveAttribute('data-ready', '');
    const run = await heroRun(page);
    await scrollAndSettle(page, 0);
    await expect.poll(() => visibleMarks(page)).toBe(1);
    const atTop = await page.locator('[data-mark]').boundingBox();
    const anchor = await page.locator('[data-mark-anchor]').boundingBox();
    expect(atTop && anchor).toBeTruthy();
    if (atTop && anchor) {
      expect(Math.abs(atTop.x - anchor.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(atTop.y - anchor.y)).toBeLessThanOrEqual(2);
      expect(atTop.width).toBeGreaterThan(64);
    }
    await scrollAndSettle(page, Math.round(run / 2));
    expect(await visibleMarks(page)).toBe(1);
    await scrollAndSettle(page, run);
    expect(await visibleMarks(page)).toBe(1);
    const mark = await page.locator('[data-mark]').boundingBox();
    const slot = await page.locator('[data-mark-slot]').boundingBox();
    expect(mark && slot).toBeTruthy();
    if (!mark || !slot) return;
    expect(Math.abs(mark.x - slot.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(mark.y - slot.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(mark.x + mark.width - (slot.x + slot.width))).toBeLessThanOrEqual(2);
    expect(Math.abs(mark.y + mark.height - (slot.y + slot.height))).toBeLessThanOrEqual(2);
  });

  test('nav hides on scroll down past the hero and returns on scroll up; the mark rides with it', async ({ page }) => {
    await open(page, 1440, 900, false);
    await page.locator('[data-hero-skip]').click();
    const nav = page.locator('header.nav');
    const pillY = async (): Promise<number> => (await page.locator('.nav-pill').boundingBox())?.y ?? Number.NaN;
    const run = await heroRun(page);
    await scrollAndSettle(page, Math.round(run / 2));
    await expect(nav).not.toHaveClass(/is-hidden/);
    await scrollAndSettle(page, run + 400);
    await scrollAndSettle(page, run + 900);
    await expect(nav).toHaveClass(/is-hidden/);
    await expect.poll(pillY).toBeLessThan(0);
    const hiddenMark = await page.locator('[data-mark]').boundingBox();
    expect(hiddenMark !== null && hiddenMark.y + hiddenMark.height <= 0).toBe(true);
    await scrollAndSettle(page, run + 500);
    await expect(nav).not.toHaveClass(/is-hidden/);
    await expect.poll(pillY).toBeGreaterThanOrEqual(10);
  });

  test('the nav is a closed island over the hero and opens (teal edge, links) as the mark lands', async ({ page }) => {
    await open(page, 1440, 900, false);
    await page.locator('[data-hero-skip]').click();
    const nav = page.locator('header.nav');
    const glassOpacity = (): Promise<string> =>
      page.locator('.nav-pill').evaluate((el) => getComputedStyle(el, '::before').opacity);
    const linksOpacity = (): Promise<string> =>
      page.locator('.nav-primary').evaluate((el) => getComputedStyle(el).opacity);
    const run = await heroRun(page);
    await scrollAndSettle(page, 0);
    await expect(nav).toHaveAttribute('data-island', 'closed');
    await expect.poll(glassOpacity).toBe('0');
    await expect.poll(linksOpacity).toBe('0');
    await scrollAndSettle(page, Math.round(run * 0.9));
    await expect(nav).toHaveAttribute('data-island', 'open');
    await expect.poll(glassOpacity).toBe('1');
    await expect.poll(linksOpacity).toBe('1');
    await scrollAndSettle(page, 0);
    await expect(nav).toHaveAttribute('data-island', 'closed');
  });

  test('nav never hides while the mobile sheet is open', async ({ page }) => {
    await open(page, 390, 844, false);
    await page.locator('[data-hero-skip]').click();
    const run = await heroRun(page);
    await scrollAndSettle(page, run + 400);
    await scrollAndSettle(page, run + 200);
    await expect(page.locator('header.nav')).not.toHaveClass(/is-hidden/);
    await page.locator('.nav-menu').click();
    await expect(page.locator('.nav-menu')).toHaveAttribute('aria-expanded', 'true');
    await page.evaluate((y) => window.scrollTo(0, y), run + 900);
    await page.waitForTimeout(400);
    await expect(page.locator('header.nav')).not.toHaveClass(/is-hidden/);
    await page.keyboard.press('Escape');
    await expect(page.locator('.nav-menu')).toHaveAttribute('aria-expanded', 'false');
  });

  test('the highlight pill slides to the hovered link', async ({ page }) => {
    await open(page, 1440, 900, true);
    const link = page.locator('.nav-links a[href="#maps"]');
    await link.hover();
    const glide = page.locator('[data-nav-glide]');
    await expect(glide).toHaveClass(/is-on/);
    const [g, l] = await Promise.all([glide.boundingBox(), link.boundingBox()]);
    expect(g !== null && l !== null && Math.abs(g.x - l.x) <= 2 && Math.abs(g.width - l.width) <= 2).toBe(true);
  });
});
