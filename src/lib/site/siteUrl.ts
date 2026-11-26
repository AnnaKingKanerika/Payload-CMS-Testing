/**
 * The public address of the website, without a trailing slash: SITE_URL / NEXT_PUBLIC_SITE_URL,
 * else Vercel's production domain, else kanerika.com. Used for absolute URLs (sitemap, robots,
 * structured data, the SEO preview).
 */
export const siteUrl = (): string =>
  (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    'https://kanerika.com'
  ).replace(/\/+$/, '')

/** Absolute URL of a site path ("/blogs/x/" → "https://…/blogs/x/"). */
export const absoluteUrl = (path: string) => (/^https?:\/\//i.test(path) ? path : `${siteUrl()}${path.startsWith('/') ? '' : '/'}${path}`)
