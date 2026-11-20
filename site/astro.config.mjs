// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Static page; /api/live opts out of prerendering (export const prerender = false) and runs as a Vercel function.
export default defineConfig({
  output: 'static',
  adapter: vercel({ maxDuration: 15 }),
  // ':where()' scoping keeps selector specificity identical to the original single stylesheet.
  scopedStyleStrategy: 'where',
  server: { port: 5180 },
});
