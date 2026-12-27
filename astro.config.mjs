import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Canonical, Open Graph and sitemap URLs need the real address. Vercel, Netlify and
// Cloudflare Pages expose it at build time, SITE_URL overrides all of them.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site =
  process.env.SITE_URL ??
  (vercel ? `https://${vercel}` : undefined) ??
  process.env.URL ??
  process.env.CF_PAGES_URL ??
  'http://localhost:4321';

export default defineConfig({
  site,
  integrations: [sitemap()],
  build: { inlineStylesheets: 'always' },
  vite: { build: { chunkSizeWarningLimit: 700 }, worker: { format: 'es' } },
});
