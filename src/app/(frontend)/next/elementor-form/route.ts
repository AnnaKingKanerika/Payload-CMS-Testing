import config from '@payload-config'
import { getPayload } from 'payload'

import { withFormErrors } from '@/lib/forms/businessEmail'
import { CONSENT_FIELD, CONSENT_MESSAGE, consentGiven } from '@/lib/forms/consent'
import { siteFormRecaptchaError, siteFormToken } from '@/lib/forms/recaptcha'
import { ensureForm, saveFormEntry } from '@/lib/forms/saveEntry'

/**
 * Forms inside the pages migrated from Elementor (src/elementor/ElementorInteractions.tsx): each
 * entry is saved in Payload Form → Submissions under the form's Elementor name, so the form appears
 * in All Forms (created on its first entry) and its notification emails are set there.
 * Plain checks: a few fields of limited length, the consent box ticked (src/elementor/render.ts
 * consentBoxes, src/lib/forms/consent.ts), a few posts per minute per address.
 */
const recent = new Map<string, number[]>()
const LIMIT = 5
const WINDOW_MS = 60_000
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

async function handlePost(request: Request): Promise<Response> {
  let body: { form?: unknown; fields?: unknown; page?: unknown; pageUrl?: unknown; recaptchaToken?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: 'Please fill in the form again.' }, { status: 400 })
  }
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (times.length >= LIMIT) return Response.json({ ok: false, error: 'Too many messages in a short time. Please try again in a minute.' }, { status: 429 })

  const form = text(body.form, 120) || 'Website form'
  const raw = body.fields && typeof body.fields === 'object' ? (body.fields as Record<string, unknown>) : {}
  const entries = Object.entries(raw).slice(0, 40)
  // Hidden honeypot fields that people never fill.
  if (entries.some(([k, v]) => /honeypot|^website$/i.test(k) && text(v, 10))) return new Response(null, { status: 204 })
  const values: Record<string, string> = {}
  for (const [k, v] of entries) {
    const key = k.replace(/[^\w-]/g, '').slice(0, 60)
    const value = text(v, 5000)
    if (key && value) values[key] = value
  }
  if (!Object.keys(values).length) return Response.json({ ok: false, error: 'Please fill in the form.' }, { status: 400 })
  const email = Object.entries(values).find(([k]) => /mail/i.test(k))?.[1]
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 })
  if (!consentGiven(values[CONSENT_FIELD])) return Response.json({ ok: false, error: CONSENT_MESSAGE }, { status: 400 })

  times.push(now)
  recent.set(ip, times)
  const payload = await getPayload({ config })
  // reCAPTCHA (forms with it on in All Forms; src/lib/forms/recaptcha.ts).
  const spamError = await siteFormRecaptchaError(payload, form, siteFormToken(request, body), ip === 'local' ? undefined : ip)
  if (spamError) return Response.json({ ok: false, error: spamError }, { status: 400 })
  await saveFormEntry(payload, form, values, { page: text(body.page, 200), pageUrl: text(body.pageUrl, 500) })
  return Response.json({ ok: true, ...(await confirmationOf(payload, form)) })
}

/**
 * What the visitor sees after sending, from the form's confirmation in All Forms: "Redirect" sends
 * them to a page (e.g. an e-book popup opening its PDF, as Elementor's "Redirect" action did);
 * "Message" shows the form's own text under it (as Elementor's success message did).
 */
async function confirmationOf(payload: Awaited<ReturnType<typeof getPayload>>, title: string): Promise<{ redirect?: string; message?: string }> {
  const id = await ensureForm(payload, title, [])
  const f = (await payload.findByID({ collection: 'forms', id, depth: 1, overrideAccess: true }).catch(() => null)) as {
    confirmationType?: string | null
    confirmationMessage?: unknown
    redirect?: { type?: string | null; url?: string | null; reference?: { value?: unknown } | null } | null
  } | null
  if (f?.confirmationType === 'redirect') {
    const ref = f.redirect?.type === 'reference' ? (f.redirect.reference?.value as { path?: string | null } | null) : null
    const url = ref?.path || f.redirect?.url || ''
    return /^(https?:\/\/|\/)/.test(url) ? { redirect: url } : {}
  }
  const words: string[] = []
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    const o = n as { text?: unknown; children?: unknown[]; root?: unknown }
    if (typeof o.text === 'string') words.push(o.text)
    if (o.root) walk(o.root)
    o.children?.forEach(walk)
  }
  walk(f?.confirmationMessage)
  const message = words.join(' ').replace(/\s+/g, ' ').trim()
  return message ? { message } : {}
}

/** A personal email address (or other refused input) is answered with { ok: false, error }. */
export const POST = withFormErrors(handlePost)
