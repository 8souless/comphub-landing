import type { APIRoute } from 'astro';
import { pickEnv } from '../../lib/server-env';
import { buildTournamentsWithVods } from '../../lib/tournaments-vods';

export const prerender = false;

const CACHE_OK = 'public, s-maxage=60, stale-while-revalidate=120';
const CACHE_ERROR = 'public, s-maxage=10';

export const GET: APIRoute = async () => {
  const body = await buildTournamentsWithVods(pickEnv());
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': body.status === 'error' ? CACHE_ERROR : CACHE_OK,
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
