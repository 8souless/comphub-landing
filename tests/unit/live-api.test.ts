import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET, prerender } from '../../src/pages/api/live';
import { resetTournamentsCache } from '../../src/lib/tournaments-source';

const call = () => GET({} as Parameters<typeof GET>[0]) as Promise<Response>;

afterEach(() => {
  vi.unstubAllGlobals();
  resetTournamentsCache();
});

describe('GET /api/live', () => {
  it('is on demand and sends only the three env names to the logic', async () => {
    expect(prerender).toBe(false);
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(String(u));
      return { ok: false, status: 500, json: async () => ({}) };
    });
    vi.stubEnv('TWITCH_CLIENT_ID', '');
    const res = await call();
    expect(res.status).toBe(200);
    expect(urls.some((u) => u.includes('twitch.tv'))).toBe(false);
  });

  it('caches 60 s + SWR when healthy, with nosniff', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => ({ tournaments: [] }) }));
    const res = await call();
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=60, stale-while-revalidate=300');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect((await res.json()).degraded).toBe(false);
  });

  it('caches only 10 s when every source failed', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 503, json: async () => ({}) }));
    const res = await call();
    expect(res.headers.get('Cache-Control')).toBe('public, s-maxage=10');
    expect((await res.json()).degraded).toBe(true);
  });
});
