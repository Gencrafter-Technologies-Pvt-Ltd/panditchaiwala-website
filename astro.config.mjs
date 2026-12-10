import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL / SITE_BASE are set by the deploy workflow.
//   Netlify / custom domain  -> SITE_BASE unset ("/")
//   GitHub Pages project URL -> SITE_BASE="/panditchaiwala-website"
const site = process.env.SITE_URL || 'https://panditchai8793.netlify.app';
const base = process.env.SITE_BASE || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  build: { inlineStylesheets: 'auto' },
  compressHTML: true,
});
