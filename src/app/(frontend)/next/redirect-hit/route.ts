import config from '@payload-config'
import { getPayload } from 'payload'

import { PROXY_KEY_HEADER, proxyKey } from '@/lib/loginGate'

/**
 * POST /next/redirect-hit {id} → the redirect was served: hits + 1 and Last Access = now, in one
 * atomic SQL update (never read-then-write). Sent by the proxy in the background (waitUntil), after
 * the visitor already has the redirect. Only the proxy may call it (shared key header). Writes the
 * row directly, without Payload hooks, so a hit does not rebuild the redirect cache.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret || request.headers.get(PROXY_KEY_HEADER) !== (await proxyKey(secret))) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }
  const id = Number(((await request.json().catch(() => null)) as { id?: unknown } | null)?.id)
  if (!Number.isInteger(id) || id <= 0) return Response.json({ ok: false }, { status: 400 })
  const payload = await getPayload({ config })
  const pool = (payload.db as unknown as { pool: { query: (q: string, v: unknown[]) => Promise<unknown> } }).pool
  await pool.query('update redirects set hits = coalesce(hits, 0) + 1, last_access = now() where id = $1', [id])
  return Response.json({ ok: true })
}
