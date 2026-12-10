/** Prefix a site path with the deploy base (GitHub Pages serves from /<repo>/). */
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const u = (path = '/') => (path.startsWith('http') ? path : `${base}${path.startsWith('/') ? path : '/' + path}`);
export const img = (path: string) => u(`/img/${path}`);
