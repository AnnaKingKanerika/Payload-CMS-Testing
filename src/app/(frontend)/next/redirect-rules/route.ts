import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import { PROXY_KEY_HEADER, proxyKey } from '@/lib/loginGate'
import { buildRuleSet, REDIRECTS_TAG } from '@/lib/redirects/build'

/**
 * GET /next/redirect-rules → every active redirect (and 410 rule) as one JSON rule set, for the proxy (src/proxy.ts).
 * Built from the database only when the cache is empty: Redirects hooks (and content changes) clear
 * it with revalidateTag('redirects'). Only the proxy may read it (shared key header).
 */
// revalidate: a safety net for changes the hooks cannot announce (import scripts run outside Next.js).
const cachedRules = unstable_cache(async () => buildRuleSet(await getPayload({ config })), ['redirect-rules-v2'], {
  tags: [REDIRECTS_TAG],
  revalidate: 300,
})

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret || request.headers.get(PROXY_KEY_HEADER) !== (await proxyKey(secret))) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }
  return Response.json(await cachedRules(), { headers: { 'Cache-Control': 'no-store' } })
}
