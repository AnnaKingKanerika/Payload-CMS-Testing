import config from '@payload-config'
import { after } from 'next/server'
import { getPayload } from 'payload'

import { cleanReferrer, isBot, loggablePath, recordNotFound } from '@/lib/redirects/notFoundLog'

/** Visits logged per visitor (IP) per minute, at most; the rest are dropped (one server's memory). */
const PER_MINUTE = 20
const seen = new Map<string, { n: number; until: number }>()

function throttled(ip: string): boolean {
  const now = Date.now()
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k)
  const s = seen.get(ip)
  if (!s || s.until < now) {
    seen.set(ip, { n: 1, until: now + 60_000 })
    return false
  }
  s.n += 1
  return s.n > PER_MINUTE
}

/**
 * POST /next/not-found-hit {path, referrer} → Tools → 404 Log: the website's 404 page sends this from
 * the visitor's browser (src/components/site/NotFoundLogger.tsx), so every visit counts even though the
 * 404 page itself is cached. Answers at once; the row is written after the answer (after()).
 * Only this site's own pages can send it; bots, files, admin paths and probes are not logged
 * (src/lib/redirects/notFoundLog.ts).
 */
export async function POST(request: Request): Promise<Response> {
  const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
  const site = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  // Same website only (the browser says so; older browsers: the Origin header's host).
  const sameSite = site ? site === 'same-origin' : Boolean(origin && host && safeHost(origin) === host)
  if (!sameSite || isBot(request.headers.get('user-agent'))) return done()

  const body = (await request.json().catch(() => null)) as { path?: unknown; referrer?: unknown } | null
  const path = loggablePath(body?.path)
  if (!path) return done()
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown'
  if (throttled(ip)) return done()
  const referrer = cleanReferrer(body?.referrer)

  after(async () => {
    try {
      const payload = await getPayload({ config })
      const pool = (payload.db as unknown as { pool: Parameters<typeof recordNotFound>[0] }).pool
      await recordNotFound(pool, path, referrer)
    } catch (e) {
      console.error('[404 log]', e instanceof Error ? e.message : e)
    }
  })
  return done()
}

function safeHost(url: string): string | null {
  try {
    return new URL(url).host
  } catch {
    return null
  }
}
