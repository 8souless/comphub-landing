// GET /api/live: live Twitch status + last broadcast, tournaments and the newest official Warzone headlines, as one
// small JSON.
// Rendered on demand (a Vercel function); the rest of the site is static. Logic lives in src/lib/live.ts.
//
// Response: { channels: [{ name, live, title, viewers, lastVod: { id, title, date, duration, thumbnail } | null }],
//             tournaments: { upcoming: [...], past: [...] }, news: [{ title, date, kind, url }], updatedAt }
import type { APIRoute } from 'astro';
import { buildLive, emptyLive } from '../../lib/live';
import type { LiveResponse } from '../../lib/live-types';

export const prerender = false;

export const GET: APIRoute = async () => {
  let body: LiveResponse;
  try {
    body = await buildLive();
  } catch {
    body = emptyLive();
  }
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 's-maxage=60, stale-while-revalidate=300',
    },
  });
};
