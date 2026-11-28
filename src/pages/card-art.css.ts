import type { APIRoute } from 'astro';
import { getAssets } from '../lib/assets';

/** Card art URL as a CSS variable, served as a same-origin stylesheet (no inline styles under CSP). */
export const GET: APIRoute = () => {
  const url = getAssets().cards?.url ?? '';
  return new Response(`:root{--cards:url('${url}')}\n`, {
    headers: { 'Content-Type': 'text/css; charset=utf-8' },
  });
};
