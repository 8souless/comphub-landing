import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// `astro build` only: in `astro dev` the adapter's header CSP would also hit Vite's unhashed dev <style> tags (Astro
// applies the 'adapter' CSP destination to dev responses), which blocks every dev stylesheet.
const isBuild = process.argv.slice(2).includes('build');

export default defineConfig({
  output: 'static',
  // staticHeaders: the CSP (with its build-time script/style hashes) ships as a real Content-Security-Policy response
  // header for every prerendered page (.vercel/output/config.json) instead of a <meta>, so frame-ancestors is enforced.
  // It is not copied into vercel.json: a static copy would carry stale hashes on the next build.
  adapter: vercel({ staticHeaders: isBuild }),
  server: { port: 4321 },
  // React islands only for the Kokonut UI components on /order (src/components/kokonutui); Tailwind is imported by
  // that page alone (src/styles/order.css), so the rest of the site keeps its own CSS and ships no React.
  integrations: [react()],
  // optimizeDeps.include: pre-bundle the island's dependencies at dev start, so the first visit to /order does not
  // trigger a mid-session re-optimisation that invalidates modules other pages already loaded (504 Outdated Optimize Dep).
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'motion/react', 'lucide-react', 'clsx', 'tailwind-merge'],
    },
  },
  build: { inlineStylesheets: 'always' },
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        // *.cloudfront.net: Twitch's VOD storyboard strips (the desk monitor's replay); images only.
        "img-src 'self' data: blob: https://*.jtvnw.net https://*.cloudfront.net",
        "media-src 'self' blob:",
        "font-src 'self'",
        "connect-src 'self' blob:",
        'frame-src https://player.twitch.tv',
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ],
    },
  },
});
