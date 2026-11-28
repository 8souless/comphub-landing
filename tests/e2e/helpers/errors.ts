import type { Page } from '@playwright/test';

export interface ErrorLog {
  list: string[];
}

/** Collects console errors, page errors and CSP violations for the lifetime of the page. */
export function collectErrors(page: Page): ErrorLog {
  const log: ErrorLog = { list: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.list.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => log.list.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => {
    if (r.resourceType() !== 'media') log.list.push(`requestfailed: ${r.url()}`);
  });
  return log;
}
