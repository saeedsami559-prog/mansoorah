// Where this build will be served. GitHub Pages: /mansoorah/ on github.io. Cloudflare Pages, Vercel or Netlify: the
// root of their own address. SITE_URL (and BASE_PATH) override it, e.g. when the Cloudflare project name differs.
const onRoot = Boolean(process.env.CF_PAGES || process.env.WORKERS_CI || process.env.VERCEL || process.env.NETLIFY);
export const GH_SITE = 'https://saeedsami559-prog.github.io/mansoorah';
export const BASE = process.env.BASE_PATH ?? (onRoot ? '/' : '/mansoorah/');
export const SITE = (process.env.SITE_URL ?? (onRoot ? 'https://mansoorah.pages.dev' : GH_SITE)).replace(/\/$/, '');
