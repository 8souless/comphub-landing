import { expect, test } from '@playwright/test';
import { collectErrors } from './helpers/errors';

test.describe('/order (Kokonut UI preview)', () => {
  test('renders the three components, never charges, is noindex and has no console errors', async ({ page }) => {
    const errors = collectErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/order');
    await expect(page.locator('h1')).toHaveText('Order CompHub gear');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    for (const label of ['Checkout', 'Order status', 'Receipt']) {
      await expect(page.getByText(new RegExp(`^\\d{2} / ${label}$`))).toBeVisible();
    }
    await expect(page.getByText('Operator hoodie').first()).toBeVisible();
    await page.getByRole('button', { name: /^Pay/ }).click();
    // Shown under the order (and repeated in the component's screen reader announcement).
    await expect(page.getByText('The CompHub store is not open yet. Nothing was charged.').first()).toBeVisible();
    await expect(page.getByText(/^Paid|Done\. You will get a message/)).toHaveCount(0);
    expect(errors.list).toEqual([]);
  });

  test('the landing page ships no React island', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('astro-island')).toHaveCount(0);
  });
});
