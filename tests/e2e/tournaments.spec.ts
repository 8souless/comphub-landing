import { expect, test, type Page } from '@playwright/test';
import { collectErrors } from './helpers/errors';

const NOW = Date.now();
const iso = (offsetMs: number): string => new Date(NOW + offsetMs).toISOString();
const DAY = 86_400_000;

const format = { teamSize: 3, games: 6, mode: 'placement', targetScore: null };
const event = (over: Record<string, unknown>): Record<string, unknown> => ({
  slug: 'cup',
  name: 'Beru Cup',
  date: iso(DAY),
  host: 'BERU',
  status: 'upcoming',
  format,
  stream: 'thelastsafe',
  url: 'https://wzlabs.it/tournament/cup',
  leaderboard: null,
  ...over,
});

const body = (status: string, upcoming: unknown[], past: unknown[] = []): string =>
  JSON.stringify({ status, upcoming, past, updatedAt: new Date(NOW).toISOString() });

async function openWith(page: Page, mock: { status: number; body: string } | 'abort'): Promise<void> {
  await page.route('**/api/tournaments', (route) =>
    mock === 'abort'
      ? route.abort()
      : route.fulfill({ status: mock.status, contentType: 'application/json', body: mock.body }),
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?lenis=0');
  await page.waitForSelector('[data-hero]');
  await page.locator('#tournaments').evaluate((el) => el.scrollIntoView({ block: 'start' }));
}

const root = (page: Page) => page.locator('[data-tournaments]');

test.describe('tournaments act states (mocked /api/tournaments)', () => {
  test('live event: featured card shows the live chip and standings', async ({ page }) => {
    const live = event({
      status: 'live',
      date: iso(-3_600_000),
      leaderboard: [
        { position: 1, team: 'Alpha', score: 7, games: 3 },
        { position: 2, team: 'Bravo', score: 5, games: 3 },
      ],
    });
    await openWith(page, { status: 200, body: body('ok', [live, event({ slug: 'next', name: 'Next Cup' })]) });
    await expect(root(page)).toHaveAttribute('data-state', 'ok');
    const featured = page.locator('[data-t-featured] .tfeat');
    await expect(featured).toHaveClass(/tfeat--live/);
    await expect(featured.locator('.tfeat-name')).toHaveText('Beru Cup');
    await expect(featured.locator('.tfeat-board-row')).toHaveCount(2);
    await expect(featured.locator('.tfeat-cta')).toHaveText('Follow live');
    // Series index lists every upcoming event (featured included), the featured series marked active.
    await expect(page.locator('[data-t-series] .srow')).toHaveCount(2);
    await expect(page.locator('[data-t-series] .series.is-active .series-name')).toHaveText('BERU');
    await expect(page.locator('[data-t-empty]')).toBeHidden();
    await expect(page.locator('[data-t-error]')).toBeHidden();
  });

  test('upcoming only: featured card and a local-time datetime', async ({ page }) => {
    await openWith(page, { status: 200, body: body('ok', [event({ name: 'Friday Scrims' })]) });
    await expect(root(page)).toHaveAttribute('data-state', 'ok');
    await expect(page.locator('[data-t-featured] .tfeat-name')).toHaveText('Friday Scrims');
    await expect(page.locator('[data-t-featured] time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
    await expect(page.locator('[data-t-empty]')).toBeHidden();
  });

  test('empty: shows the empty state with a way forward and recent events when present', async ({ page }) => {
    const past = event({ slug: 'old', name: 'Old Cup', status: 'finished', date: iso(-5 * DAY) });
    await openWith(page, { status: 200, body: body('ok', [], [past]) });
    await expect(root(page)).toHaveAttribute('data-state', 'empty');
    await expect(page.locator('[data-t-empty]')).toBeVisible();
    await expect(page.locator('[data-t-empty] a')).toHaveCount(2);
    await expect(page.locator('[data-t-past] .pc-slide')).toHaveCount(1);
    await expect(page.locator('[data-t-past-wrap]')).toBeVisible();
    await expect(page.locator('[data-t-error]')).toBeHidden();
  });

  for (const [name, mock] of [
    ['upstream status error', { status: 200, body: body('error', []) }],
    ['http 500', { status: 500, body: '{}' }],
    ['malformed json', { status: 200, body: '{nope' }],
    ['network failure', 'abort'],
  ] as const) {
    test(`error (${name}): alert with retry, no featured card`, async ({ page }) => {
      await openWith(page, mock);
      await expect(root(page)).toHaveAttribute('data-state', 'error');
      await expect(page.locator('[data-t-error]')).toBeVisible();
      await expect(page.locator('[data-t-retry]')).toBeVisible();
      await expect(page.locator('[data-t-featured] .tfeat')).toHaveCount(0);
      await expect(page.locator('[data-t-loading]')).toBeHidden();
      // The polite status region announces; the panel is not a second (assertive) alert.
      await expect(page.locator('[data-t-error]')).not.toHaveAttribute('role', 'alert');
      await expect(page.locator('[data-t-status]')).toHaveText(/unavailable/);
    });
  }

  test('retry recovers from an error', async ({ page }) => {
    let calls = 0;
    await page.route('**/api/tournaments', (route) => {
      calls += 1;
      return calls === 1
        ? route.fulfill({ status: 500, body: '{}' })
        : route.fulfill({ status: 200, contentType: 'application/json', body: body('ok', [event({})]) });
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lenis=0');
    await page.waitForSelector('[data-hero]');
    await page.evaluate(() => window.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, cancelable: true, bubbles: true })));
    await page.locator('#tournaments').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect(root(page)).toHaveAttribute('data-state', 'error');
    await page.locator('[data-t-retry]').click();
    await expect(root(page)).toHaveAttribute('data-state', 'ok');
    await expect(page.locator('[data-t-featured] .tfeat')).toHaveCount(1);
    // Focus lands on the heading of what loaded, not on <body>.
    await expect(page.locator('[data-t-featured] .tfeat-name')).toBeFocused();
  });

  test('retry that fails again focuses the error heading', async ({ page }) => {
    await openWith(page, { status: 500, body: '{}' });
    await expect(root(page)).toHaveAttribute('data-state', 'error');
    await page.locator('[data-t-retry]').click();
    await expect(page.locator('[data-t-error] .tour-state-title')).toBeFocused();
    await expect(page.locator('[data-t-error] .tour-state-title')).toHaveAttribute('tabindex', '-1');
  });

  test('series index is a labelled group, not a second navigation landmark', async ({ page }) => {
    await openWith(page, { status: 200, body: body('ok', [event({})]) });
    await expect(page.locator('#tournaments nav')).toHaveCount(0);
    const group = page.getByRole('group', { name: 'By series' });
    await expect(group).toHaveCount(1);
    await expect(group.locator('.series-count .sr-only')).toHaveText(' event');
    await expect(group.locator('.series-count')).not.toHaveAttribute('aria-label', /.*/);
  });

  test('a refresh with the same data re-renders nothing; a changed one keeps focus on the same link', async ({ page }) => {
    let name = 'Beru Cup';
    await page.route('**/api/tournaments', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: body('ok', [event({ name }), event({ slug: 'two', name: 'Two', url: 'https://wzlabs.it/tournament/two', date: iso(2 * DAY) })]) }),
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?lenis=0');
    await page.locator('#tournaments').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const link = page.locator('[data-t-series] a[href="https://wzlabs.it/tournament/two"]');
    await expect(link).toHaveCount(1);
    await link.focus();
    const marker = await link.evaluate((el) => {
      (el as HTMLElement & { __mark?: number }).__mark = 1;
      return 1;
    });
    expect(marker).toBe(1);
    const refresh = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const responses = () => page.waitForResponse('**/api/tournaments');
    await Promise.all([responses(), refresh()]);
    await page.waitForTimeout(100);
    // Same data: the very same node is still there and focused.
    expect(await link.evaluate((el) => (el as HTMLElement & { __mark?: number }).__mark)).toBe(1);
    await expect(link).toBeFocused();
    name = 'Beru Cup Renamed';
    await Promise.all([responses(), refresh()]);
    await expect(page.locator('[data-t-featured] .tfeat-name')).toHaveText('Beru Cup Renamed');
    // New nodes, focus restored to the link with the same href.
    expect(await link.evaluate((el) => (el as HTMLElement & { __mark?: number }).__mark)).toBeUndefined();
    await expect(link).toBeFocused();
  });

  test('partial: results render with the partial notice', async ({ page }) => {
    await openWith(page, { status: 200, body: body('partial', [event({})]) });
    await expect(root(page)).toHaveAttribute('data-state', 'partial');
    await expect(page.locator('[data-t-partial]')).toBeVisible();
    await expect(page.locator('[data-t-featured] .tfeat')).toHaveCount(1);
  });

  test('series index groups upcoming events and marks the featured series with the lime dot', async ({ page }) => {
    const upcoming = [
      event({ slug: 'p7', name: 'La Privata dei Soldati #7', host: 'TLS' }),
      event({ slug: 'bv', name: 'TLS x BV Cup', host: 'TLS', date: iso(2 * DAY) }),
      event({ slug: 'p8', name: 'La Privata dei Soldati #8', host: 'TLS', date: iso(3 * DAY) }),
    ];
    await openWith(page, { status: 200, body: body('ok', upcoming) });
    const series = page.locator('[data-t-series] .series');
    await expect(series).toHaveCount(2);
    await expect(series.nth(0).locator('.series-name')).toHaveText('La Privata dei Soldati');
    await expect(series.nth(0)).toHaveClass(/is-active/);
    await expect(series.nth(0).locator('.srow')).toHaveCount(2);
    await expect(series.nth(1)).not.toHaveClass(/is-active/);
    const dot = await series.nth(0).locator('.series-dot').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(dot).toBe('rgb(200, 243, 29)');
    await expect(page.locator('[data-t-featured] .tour-label')).toHaveText('La Privata dei Soldati');
  });

  test('past carousel: VOD and event links in the detail, never the VOD title, placeholder without thumbnail', async ({ page }) => {
    const finished = { status: 'finished', host: 'TLS', leaderboard: null };
    const past = [
      event({
        ...finished,
        slug: 'p6',
        name: 'La Privata dei Soldati #6',
        date: iso(-5 * DAY),
        url: 'https://wzlabs.it/tournament/p6',
        vod: { url: 'https://www.twitch.tv/videos/2300000001', thumbnail: null, title: 'Team Alpha wins it all', durationSec: 13_330 },
      }),
      event({
        ...finished,
        slug: 'ig',
        name: 'TLS IG Night',
        date: iso(-12 * DAY),
        url: 'https://wzlabs.it/tournament/ig',
        vod: {
          url: 'https://www.twitch.tv/videos/2300000002',
          thumbnail: 'https://static-cdn.jtvnw.net/cf_vods/x/thumb0-640x360.jpg',
          title: 'Bravo champions',
          durationSec: 2525,
        },
      }),
      event({ ...finished, slug: 'old', name: 'Old Cup', date: iso(-20 * DAY), url: 'https://wzlabs.it/tournament/old' }),
      event({ ...finished, slug: 'evil', name: 'Evil Cup', date: iso(-21 * DAY), vod: { url: 'https://evil.example/v', thumbnail: null, title: 'x', durationSec: 9 } }),
    ];
    await page.route('**/static-cdn.jtvnw.net/**', (route) => route.fulfill({ status: 404, body: '' }));
    await openWith(page, { status: 200, body: body('ok', [event({})], past) });
    const slides = page.locator('[data-t-past] .pc-slide');
    const detail = page.locator('[data-pc-detail]');
    const next = page.locator('[data-pc-next]');
    await expect(slides).toHaveCount(4);
    await expect(page.locator('[data-t-past-wrap]')).toBeVisible();

    const first = slides.nth(0);
    await expect(first).toHaveAttribute('aria-current', 'true');
    await expect(first).toHaveAttribute('aria-label', '1 of 4: La Privata dei Soldati #6');
    await expect(first.locator('.pc-ph .pc-play')).toHaveCount(1);
    // Visible short form, spoken long form.
    await expect(first.locator('.pc-dur [aria-hidden="true"]')).toHaveText('3:42:10');
    await expect(first.locator('.pc-dur .sr-only')).toHaveText('Length 3 h 42 min');
    await expect(detail.locator('[data-d-name]')).toHaveText('La Privata dei Soldati #6');
    await expect(detail.locator('.pc-vod')).toHaveAttribute('href', 'https://www.twitch.tv/videos/2300000001');
    await expect(detail.locator('.pc-event')).toHaveAttribute('href', 'https://wzlabs.it/tournament/p6');

    const thumb = slides.nth(1).locator('img.pc-thumb');
    await expect(thumb).toHaveAttribute('src', /jtvnw\.net/);
    await expect(thumb).toHaveAttribute('loading', 'lazy');
    await expect(thumb).toHaveAttribute('alt', '');

    // No VOD: no Watch link and no play glyph; a VOD with a non-Twitch url is dropped by validation.
    await next.click();
    await next.click();
    await expect(detail.locator('[data-d-name]')).toHaveText('Old Cup');
    await expect(detail.locator('.pc-vod')).toHaveCount(0);
    await expect(slides.nth(2).locator('.pc-play')).toHaveCount(0);
    await next.click();
    await expect(detail.locator('[data-d-name]')).toHaveText('Evil Cup');
    await expect(detail.locator('.pc-vod')).toHaveCount(0);

    // Product rule: the raw VOD title (it can name teams or winners) never reaches the page.
    const text = await page.locator('#tournaments').innerText();
    for (const banned of ['Team Alpha wins it all', 'Bravo champions']) expect(text).not.toContain(banned);
  });

  test('past carousel moves with the prev / next buttons and the arrow keys', async ({ page }) => {
    const past = Array.from({ length: 8 }, (_, i) =>
      event({ slug: `p${i}`, name: `Past Cup ${i}`, status: 'finished', date: iso(-(i + 1) * DAY) }),
    );
    await openWith(page, { status: 200, body: body('ok', [event({})], past) });
    const track = page.locator('[data-t-past]');
    const slides = track.locator('.pc-slide');
    const name = page.locator('[data-pc-detail] [data-d-name]');
    await expect(slides).toHaveCount(8);
    await expect(track).toHaveAttribute('tabindex', '0');
    const prev = page.locator('[data-pc-prev]');
    const next = page.locator('[data-pc-next]');
    // aria-disabled, not disabled: still focusable, announced as dimmed, and a click at the start does nothing.
    await expect(prev).toHaveAttribute('aria-disabled', 'true');
    await expect(prev).not.toHaveAttribute('disabled', /.*/);
    await prev.focus();
    await expect(prev).toBeFocused();
    await prev.dispatchEvent('click');
    await expect(name).toHaveText('Past Cup 0');
    for (const btn of [prev, next]) {
      const box = await btn.boundingBox();
      expect(box !== null && box.width >= 44 && box.height >= 44).toBe(true);
    }
    await next.click();
    await expect(name).toHaveText('Past Cup 1');
    await expect(slides.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(prev).toHaveAttribute('aria-disabled', 'false');
    await track.focus();
    await page.keyboard.press('ArrowRight');
    await expect(name).toHaveText('Past Cup 2');
    await page.keyboard.press('End');
    await expect(name).toHaveText('Past Cup 7');
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Home');
    await expect(name).toHaveText('Past Cup 0');
  });

  test('hostile payload is rendered as text, not markup', async ({ page }) => {
    const errors = collectErrors(page);
    const evil = event({ name: '<img src=x onerror=alert(1)>', url: 'https://evil.example/x' });
    await openWith(page, { status: 200, body: body('ok', [evil]) });
    await expect(page.locator('[data-t-featured] .tfeat-name')).toHaveText('<img src=x onerror=alert(1)>');
    await expect(page.locator('[data-t-featured] img')).toHaveCount(0);
    expect(errors.list).toEqual([]);
  });
});
