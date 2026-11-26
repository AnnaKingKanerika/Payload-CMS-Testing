import { getSeoSettings } from '@/lib/site/data'
import { absoluteUrl } from '@/lib/site/siteUrl'

/**
 * /robots.txt. Settings > General "Discourage search engines" ticked: the whole site is blocked,
 * with a "Noindex: /" line as well (an old directive Google stopped reading in 2019; the pages'
 * noindex meta tag and X-Robots-Tag header are what keep them out of results). Otherwise:
 * everything open except the CMS and its API, plus the sitemap.
 */
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const { noindexSite } = await getSeoSettings()
  const body = noindexSite
    ? [
        '# Search engines are discouraged from indexing this site (Settings > General > Search engine visibility).',
        'User-agent: *',
        'Disallow: /',
        'Noindex: /',
        '',
      ].join('\n')
    : ['User-agent: *', 'Allow: /', 'Disallow: /admin/', 'Disallow: /api/', 'Disallow: /next/', '', `Sitemap: ${absoluteUrl('/sitemap.xml')}`, ''].join('\n')
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } })
}
