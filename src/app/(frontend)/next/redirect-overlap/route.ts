import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * GET /next/redirect-overlap?pattern=^/old/(.+)$&id=12 → the exact redirects whose Old URL this
 * regex also matches (shown as a warning on the redirect's edit screen: the exact rule is checked
 * first, so the regex never applies to those addresses). Logged-in users only.
 */
export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const params = new URL(request.url).searchParams
  const pattern = (params.get('pattern') ?? '').slice(0, 500)
  const self = Number(params.get('id')) || 0
  let re: RegExp
  try {
    re = new RegExp(pattern, 'i')
  } catch (e) {
    return Response.json({ valid: false, error: e instanceof Error ? e.message : 'Invalid pattern', matches: [], total: 0 })
  }
  if (!pattern) return Response.json({ valid: true, matches: [], total: 0 })

  const { docs } = await payload.find({
    collection: 'redirects',
    where: { isPattern: { not_equals: true } },
    depth: 0,
    limit: 0,
    pagination: false,
    select: { from: true },
    overrideAccess: false,
    user,
  })
  const hits = docs
    .filter((d) => d.id !== self)
    .map((d) => d.from as string)
    .filter((from) => {
      const bare = from.replace(/\/+$/, '') || '/'
      return re.test(from) || re.test(bare) || re.test(`${bare}/`)
    })
  return Response.json({ valid: true, matches: hits.slice(0, 10), total: hits.length }, { headers: { 'Cache-Control': 'no-store' } })
}
