import type { APIRoute } from 'astro';
import { DEFAULT_CHANNEL } from '../../lib/live-types';
import { channelList } from '../../lib/live';
import { pickEnv } from '../../lib/server-env';
import { fetchVods, type VodsResult } from '../../lib/twitch-vods';

export const prerender = false;

const CACHE_OK = 'public, s-maxage=600, stale-while-revalidate=1200';
const CACHE_ERROR = 'public, s-maxage=10';

const respond = (body: VodsResult & { updatedAt: string }, status: number): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 && body.status === 'ok' ? CACHE_OK : CACHE_ERROR,
      'X-Content-Type-Options': 'nosniff',
    },
  });

/** GET /api/vods[?login=] -> { status, vods, updatedAt }. Only logins in TWITCH_CHANNELS (default thelastsafe). */
export const GET: APIRoute = async ({ url }) => {
  const env = pickEnv();
  const allowed = channelList(env);
  const asked = url.searchParams.get('login');
  const login = asked === null ? (allowed[0] ?? DEFAULT_CHANNEL) : asked.trim().toLowerCase();
  const updatedAt = new Date().toISOString();
  if (!allowed.includes(login)) return respond({ status: 'error', vods: [], updatedAt }, 400);
  const result = await fetchVods(login, { env });
  return respond({ ...result, updatedAt }, 200);
};
