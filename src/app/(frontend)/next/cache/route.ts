import config from '@payload-config'
import { getPayload } from 'payload'

import { hasRole, type Role } from '@/access'
import { purgeFeeds, purgePage, purgeRedirects, purgeSection, purgeWholeSite, toSitePath } from '@/lib/site/cachePurge'

/**
 * POST /next/cache { scope, path? } → clears one of the website's caches (admin bar → Clear cache,
 * src/components/admin/CacheMenu). Logged-in users only:
 *
 * - page: one address (e.g. the page being edited); section: an address and everything under it;
 * - redirects: the redirect rules; feeds: the YouTube and podcast feeds;
 * - site: every page. Administrators and editors only, at most once a minute (per server), as it
 *   makes every next visit slower until the pages are built again.
 *
 * GET /next/cache?browser=1 → clears the cached files of this website in the asking browser only
 * (Clear-Site-Data). Visitors' browsers keep nothing stale: pages are always checked with the
 * server (Cache-Control: max-age=0, must-revalidate).
 */

const SITE_COOLDOWN_MS = 60_000
// Known limit: kept in this server instance's memory, so on Vercel each instance (and each cold
// start) has its own minute. A shared limit needs storage (a database row or KV); left as is.
let lastSitePurge = 0

const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status })

export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return fail('Please log in again.', 401)

  const body = (await request.json().catch(() => ({}))) as { scope?: string; path?: string }
  const who = (user as { email?: string }).email ?? String(user.id)
  const done = (message: string) => {
    payload.logger.info(`Cache cleared by ${who}: ${message}`)
    return Response.json({ ok: true, message }, { headers: { 'Cache-Control': 'no-store' } })
  }

  switch (body.scope) {
    case 'page':
    case 'section': {
      const path = toSitePath(String(body.path ?? ''))
      if (!path) return fail('Enter an address on this website, like /blogs/post-name/.')
      if (body.scope === 'page') purgePage(path)
      else purgeSection(path)
      return done(body.scope === 'page' ? `Page ${path}` : `${path} and the pages under it`)
    }
    case 'redirects':
      purgeRedirects()
      return done('Redirect rules')
    case 'feeds':
      purgeFeeds()
      return done('YouTube and podcast feeds')
    case 'site': {
      if (!hasRole(user as { role?: Role }, 'administrator', 'editor')) return fail('Only administrators and editors can clear the whole website.', 403)
      const wait = SITE_COOLDOWN_MS - (Date.now() - lastSitePurge)
      if (wait > 0) return fail(`The whole website was cleared moments ago. Try again in ${Math.ceil(wait / 1000)} s.`, 429)
      lastSitePurge = Date.now()
      purgeWholeSite()
      return done('Whole website')
    }
    default:
      return fail('Unknown cache.')
  }
}

export async function GET(request: Request): Promise<Response> {
  if (new URL(request.url).searchParams.get('browser') !== '1') return fail('Unknown cache.')
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return fail('Please log in again.', 401)
  // "cache" only: cookies stay, so nobody is logged out.
  return new Response(null, { status: 204, headers: { 'Clear-Site-Data': '"cache"', 'Cache-Control': 'no-store' } })
}
