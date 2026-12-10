import type { APIRoute } from 'astro';
export const GET: APIRoute = ({ site }) => {
  const root = new URL(import.meta.env.BASE_URL, site ?? 'https://example.com');
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', root.href.endsWith('/') ? root : root.href + '/').href}\n`, { headers: { 'Content-Type': 'text/plain' } });
};
