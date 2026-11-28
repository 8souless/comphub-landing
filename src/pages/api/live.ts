import type { APIRoute } from 'astro';
import { buildLive } from '../../lib/live';
import { pickEnv } from '../../lib/server-env';

export const prerender = false;

const CACHE_OK = 'public, s-maxage=60, stale-while-revalidate=300';
const CACHE_DEGRADED = 'public, s-maxage=10';

export const GET: APIRoute = async () => {
  const body = await buildLive(pickEnv());
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': body.degraded ? CACHE_DEGRADED : CACHE_OK,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
