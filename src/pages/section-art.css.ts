import type { APIRoute } from 'astro';
import { getTextureCss } from '../lib/brand-art';

/** Material textures (concrete, paper, grain, topo) as CSS variables, resolved by brand-art.ts at build time.
    A same-origin stylesheet, so no inline styles under the CSP. */
export const GET: APIRoute = () =>
  new Response(getTextureCss(), { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
