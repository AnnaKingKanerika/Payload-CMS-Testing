import { getSeoSettings } from '@/lib/site/data'
import { robotsBody } from '@/lib/site/robots'
import { absoluteUrl } from '@/lib/site/siteUrl'

/**
 * /robots.txt. Settings > General "Discourage search engines" ticked: the whole site is blocked
 * (the pages' noindex meta tag and X-Robots-Tag header are what keep them out of results). Otherwise:
 * the rules of Plugins → SEO Settings → Robots.txt (src/lib/site/robots.ts).
 */
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const { noindexSite, robotsTxt } = await getSeoSettings()
  const body = noindexSite
    ? [
        '# Search engines are discouraged from indexing this site (Settings > General > Search engine visibility).',
        'User-agent: *',
        'Disallow: /',
        '',
      ].join('\n')
    : robotsBody(robotsTxt, absoluteUrl('/sitemap.xml'))
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } })
}
