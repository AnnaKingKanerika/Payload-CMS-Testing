import config from '@payload-config'
import { getPayload } from 'payload'

import { checkRecaptchaKeys, getRecaptchaConfig, storedRecaptcha } from '@/lib/forms/recaptcha'

/**
 * reCAPTCHA keys (Settings → Integrations → Google reCAPTCHA v3, src/lib/forms/recaptcha.ts):
 *   GET            → { siteKey } for the website's forms (public: the site key is public by design)
 *   GET ?status=1  → set-up status for the admin screen (logged-in users; never the secret)
 *   POST {token}   → checks the saved keys with Google using a token from the admin's browser (logged-in users)
 */
export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const c = await getRecaptchaConfig(payload)
  if (!new URL(request.url).searchParams.has('status')) {
    return Response.json({ siteKey: c?.siteKey ?? null }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } })
  }
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const s = await storedRecaptcha(payload)
  return Response.json(
    {
      enabled: s?.enabled !== false,
      configured: Boolean(c),
      source: c?.source ?? null,
      siteKey: c?.siteKey ? `${c.siteKey.slice(0, 6)}…${c.siteKey.slice(-4)}` : null,
      minScore: c?.minScore ?? null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

let recent: number[] = []

export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  const now = Date.now()
  recent = recent.filter((t) => now - t < 60_000)
  if (recent.length >= 5) return Response.json({ ok: false, error: 'Please wait a minute before trying again.' }, { status: 429 })
  recent.push(now)
  const body = (await request.json().catch(() => null)) as { token?: string } | null
  const r = await checkRecaptchaKeys(payload, typeof body?.token === 'string' ? body.token : null)
  return Response.json(r, { status: r.ok ? 200 : 400 })
}
