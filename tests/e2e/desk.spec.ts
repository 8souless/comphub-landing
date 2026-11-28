import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './helpers/errors';

const SCREEN_PX = [
  [873.2, 644.1],
  [1450.0, 643.7],
  [1459.4, 952.9],
  [866.9, 960.6],
] as const;
const PLATE = { w: 2400, h: 1350 };
const TOLERANCE_PX = 3;
const VOD_URL = 'https://www.twitch.tv/videos/2468013579';

const okBody = JSON.stringify({
  status: 'ok',
  vods: [
    {
      id: '2468013579',
      title: 'Final night',
      createdAt: '2026-11-20T19:00:00Z',
      durationSec: 11_520,
      thumbnail: null,
      url: VOD_URL,
      login: 'thelastsafe',
    },
  ],
  updatedAt: '2026-11-26T10:00:00Z',
});

type Mock = { status: number; body: string } | 'abort';

async function openDesk(
  page: Page,
  mock: Mock,
  size: { width: number; height: number },
  reduce = true,
): Promise<void> {
  await page.route('**/api/vods**', (route) =>
    mock === 'abort'
      ? route.abort()
      : route.fulfill({ status: mock.status, contentType: 'application/json', body: mock.body }),
  );
  await page.addInitScript(() => sessionStorage.setItem('comphub:intro-seen', '1'));
  await page.setViewportSize(size);
  await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await page.goto('/?lenis=0');
  await page.waitForSelector('[data-desk]');
  await page.locator('#desk').evaluate((el) => el.scrollIntoView({ block: 'center' }));
}

const screen = (page: Page) => page.locator('[data-desk-screen]');
const link = (page: Page) => page.locator('[data-desk-screen-link]');

for (const size of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`screen overlay sits on the monitor glass at ${size.width}px`, async ({ page }) => {
    await openDesk(page, { status: 200, body: okBody }, size);
    await expect(screen(page)).toHaveAttribute('data-mapped', '');
    const { plate, corners } = await page.evaluate(() => {
      const img = document.querySelector('.desk-plate')!.getBoundingClientRect();
      const pts = ['tl', 'tr', 'br', 'bl'].map((c) => {
        const r = document.querySelector(`[data-screen-corner="${c}"]`)!.getBoundingClientRect();
        return [r.left, r.top];
      });
      return {
        plate: { left: img.left, top: img.top, width: img.width, height: img.height },
        corners: pts,
      };
    });
    SCREEN_PX.forEach(([x, y], i) => {
      const ex = plate.left + (x / PLATE.w) * plate.width;
      const ey = plate.top + (y / PLATE.h) * plate.height;
      expect(Math.abs(corners[i]![0]! - ex)).toBeLessThanOrEqual(TOLERANCE_PX);
      expect(Math.abs(corners[i]![1]! - ey)).toBeLessThanOrEqual(TOLERANCE_PX);
    });
  });
}

test('latest VOD: the whole screen links to it in a new tab', async ({ page }) => {
  const errors = collectErrors(page);
  await openDesk(page, { status: 200, body: okBody }, { width: 1440, height: 900 });
  await expect(screen(page)).toHaveAttribute('data-state', 'vod');
  await expect(link(page)).toHaveAttribute('href', VOD_URL);
  await expect(link(page)).toHaveAttribute('target', '_blank');
  await expect(link(page)).toHaveAttribute('rel', /noopener/);
  // Label in name (WCAG 2.5.3): the accessible name starts with the visible text.
  await expect(link(page)).toHaveAttribute(
    'aria-label',
    /^Latest broadcast, \d{1,2} \w{3} \d{4}, 3h 12m: watch on Twitch \(opens in a new tab\)$/,
  );
  await expect(screen(page).locator('.desk-vod-label')).toHaveText('Latest broadcast');
  await expect(screen(page)).not.toContainText('Final night');
  expect(errors.list).toEqual([]);
});

test('VOD error: the screen falls back to past broadcasts', async ({ page }) => {
  await openDesk(
    page,
    { status: 200, body: JSON.stringify({ status: 'blocked', vods: [] }) },
    { width: 1440, height: 900 },
  );
  await expect(screen(page)).toHaveAttribute('data-state', 'fallback');
  await expect(link(page)).toHaveAttribute('href', 'https://www.twitch.tv/thelastsafe/videos');
  await expect(screen(page)).toContainText('Past broadcasts on Twitch');
  await expect(link(page)).toHaveAttribute('aria-label', /^Past broadcasts on Twitch/);
});

test('network failure also falls back', async ({ page }) => {
  await openDesk(page, 'abort', { width: 390, height: 844 });
  await expect(screen(page)).toHaveAttribute('data-state', 'fallback');
  await expect(link(page)).toHaveAttribute('href', 'https://www.twitch.tv/thelastsafe/videos');
});

test('reduced motion: the chibi stands still, happy eyes on the screen, nothing moves after the entrance', async ({
  page,
}) => {
  await openDesk(page, { status: 200, body: okBody }, { width: 1440, height: 900 });
  await expect(screen(page)).toHaveAttribute('data-state', 'vod');
  await page.waitForTimeout(1400); // the entrance fades (opacity only) are done by now
  const state = await page.evaluate(() => {
    const desk = document.querySelector('#desk')!;
    const running = document.getAnimations().filter((a) => {
      const t = (a.effect as KeyframeEffect | null)?.target;
      return t instanceof Element && desk.contains(t) && a.playState === 'running';
    }).length;
    return {
      running,
      bob: getComputedStyle(document.querySelector('.desk-chibi-body')!).animationName,
      happy: document.querySelectorAll('.desk-eye-happy').length,
    };
  });
  expect(state).toEqual({ running: 0, bob: 'none', happy: 2 });
});

test('the chibi points at the monitor and its happy eyes look at the screen (towards it, inside the goggles)', async ({
  page,
}) => {
  await openDesk(page, { status: 200, body: okBody }, { width: 1440, height: 900 }, false);
  const geo = await page.evaluate(() => {
    const eye = document.querySelector('.desk-eye--right .desk-eye-happy')!.getBoundingClientRect();
    const chibi = document.querySelector('.desk-chibi-img')!.getBoundingClientRect();
    const screenBox = document.querySelector('[data-desk-screen]')!.getBoundingClientRect();
    return {
      eyeX: eye.left + eye.width / 2,
      chibiRight: chibi.right,
      chibiMid: chibi.left + chibi.width / 2,
      screenLeft: screenBox.left,
      bob: getComputedStyle(document.querySelector('.desk-chibi-body')!).animationName,
    };
  });
  expect(geo.eyeX).toBeGreaterThan(geo.chibiMid); // eyes turned right, towards the monitor
  expect(geo.screenLeft).toBeGreaterThan(geo.chibiMid); // the monitor is on the side he points to
  expect(geo.screenLeft - geo.chibiRight).toBeLessThan(120); // the pointing hand reaches towards it
  expect(geo.bob).toBe('desk-bob');
});

for (const reduce of [false, true]) {
  test(`${reduce ? 'reduced motion' : 'motion'}: the monitor replays the broadcast storyboard while the desk is on screen`, async ({
    page,
  }) => {
    const strip =
      'https://d3fi1amfgojobc.cloudfront.net/b9d77d014393725927f2_thelastsafe_1/storyboards/2468013579-strip-0.jpg';
    const body = JSON.parse(okBody) as { vods: Array<Record<string, unknown>> };
    body.vods[0]!.preview = strip;
    await page.route('**/*.cloudfront.net/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.alloc(0) }),
    );
    await openDesk(
      page,
      { status: 200, body: JSON.stringify(body) },
      { width: 1440, height: 900 },
      reduce,
    );
    await expect(screen(page)).toHaveAttribute('data-state', 'play');
    await expect(page.locator('.desk-replay-strip')).toHaveAttribute('src', strip);
    // The whole screen still opens the VOD; the replay takes no pointer and no focus.
    await expect(link(page)).toHaveAttribute('href', VOD_URL);
    expect(
      await page.locator('[data-desk-player]').evaluate((el) => (el as HTMLElement).inert),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(screen(page)).toHaveAttribute('data-state', 'vod');
    await expect(page.locator('.desk-replay-strip')).toHaveCount(0);
  });
}
