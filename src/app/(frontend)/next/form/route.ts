import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import { withFormErrors } from '@/lib/forms/businessEmail'
import { CONSENT_MESSAGE, consentGiven } from '@/lib/forms/consent'
import { siteFormRecaptchaError, siteFormToken } from '@/lib/forms/recaptcha'
import { saveFormEntry } from '@/lib/forms/saveEntry'
import { getSingleTemplate } from '@/lib/site/data'

/**
 * Receives the website's forms (Get Started "Let’s Transform Your Business", Newsletter, Request,
 * downloads) and saves each entry in Payload Form → Submissions, under the form's name
 * (src/lib/forms/saveEntry.ts). Plain checks only: required fields, lengths, an email shape, a hidden
 * "website" field that people leave empty (bots fill it), the consent box ticked (src/lib/forms/consent.ts)
 * and a few posts per minute per address.
 */

const recent = new Map<string, number[]>()
const LIMIT = 5
const WINDOW_MS = 60_000

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

async function handlePost(request: Request): Promise<Response> {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return Response.json({ ok: false, error: 'Please fill in the form again.' }, { status: 400 })
  }

  // Bots fill every field, people never see this one: pretend it worked.
  // The hidden trap filled in: a bot. No reply, nothing saved.
  if (text(body.website, 200)) return new Response(null, { status: 204 })

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (times.length >= LIMIT) {
    return Response.json({ ok: false, error: 'Too many messages in a short time. Please try again in a minute.' }, { status: 429 })
  }

  // reCAPTCHA (forms with it on in All Forms; src/lib/forms/recaptcha.ts), checked just before saving.
  const token = siteFormToken(request, body)
  const spam = async (payload: Payload, form: string) => {
    const error = await siteFormRecaptchaError(payload, form, token, ip === 'local' ? undefined : ip)
    return error ? Response.json({ ok: false, error }, { status: 400 }) : null
  }

  // Every form has the consent box, ticked on load and required (saveFormEntry checks it too).
  if (!consentGiven(body.consent)) return Response.json({ ok: false, error: CONSENT_MESSAGE }, { status: 400 })

  // Download forms (Post page templates, e.g. "See Full Infographic"): name + organization email,
  // then the visitor gets the post's download link, which is not in the page itself.
  if (body.kind === 'download') return download(body, ip, times, now, spam)

  // Newsletter box ("Perspectives by Kanerika"): an email address only.
  if (body.kind === 'newsletter') {
    const email = text(body.email, 160)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 })
    recent.set(ip, [...times, now])
    const payload = await getPayload({ config })
    const form = text(body.form, 80) || 'Newsletter'
    const refused = await spam(payload, form)
    if (refused) return refused
    await saveFormEntry(payload, form, { email, consent: true }, { page: text(body.page, 200), pageUrl: text(body.pageUrl, 500) })
    return Response.json({ ok: true })
  }

  // Request forms (Page Sections "Request Form", e.g. "Write for us"): name, organization email,
  // organization name, the chosen requirement and a message; no phone.
  if (body.kind === 'request') {
    const entry = {
      name: text(body.name, 120),
      email: text(body.email, 160),
      organization: text(body.organization, 160),
      requirement: text(body.requirement, 80),
      message: text(body.message, 5000),
      consent: true,
      form: text(body.form, 80) || 'Request form',
      page: text(body.page, 200),
      pageUrl: text(body.pageUrl, 500),
    }
    if (!entry.name || !entry.organization || !entry.requirement || !entry.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) {
      return Response.json({ ok: false, error: 'Please fill in all the required fields.' }, { status: 400 })
    }
    recent.set(ip, [...times, now])
    const payload = await getPayload({ config })
    const { form, page, pageUrl, ...values } = entry
    const refused = await spam(payload, form)
    if (refused) return refused
    await saveFormEntry(payload, form, values, { page, pageUrl })
    return Response.json({ ok: true })
  }

  // "Let’s Transform Your Business" (Get Started form, Elementor template 662): full name, business
  // email and queries required; callback phone optional; plus the campaign tracking values.
  const t = (body.tracking ?? {}) as Record<string, unknown>
  const entry = {
    name: text(body.name, 120),
    organization: text(body.organization, 160) || undefined,
    phone: text(body.phone, 40) || undefined,
    email: text(body.email, 160),
    message: text(body.message, 5000),
    form: text(body.form, 80) || 'Contact form',
    page: text(body.page, 200),
    pageUrl: text(body.pageUrl, 500),
    consent: true,
    tracking: Object.fromEntries(
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].map((k) => [k, text(t[k], 200) || undefined]),
    ),
  }
  if (!entry.name || !entry.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) {
    return Response.json({ ok: false, error: 'Please fill in all the required fields.' }, { status: 400 })
  }

  recent.set(ip, [...times, now])
  const payload = await getPayload({ config })
  const { form, page, pageUrl, tracking, ...values } = entry
  const refused = await spam(payload, form)
  if (refused) return refused
  await saveFormEntry(payload, form, values, { page, pageUrl, tracking })
  return Response.json({ ok: true })
}

/** Files given out by the download forms, first match wins: a chosen PDF, then the infographic link field. */
const DOWNLOAD_FILES = ['infographic_pdf', 'whitepaper_pdf', 'checklist_pdf', 'datasheet_pdf'] as const
const DOWNLOAD_FIELDS = ['infographics_download_link'] as const

/**
 * Content types with a download form. Checklists and datasheets have one fixed form (their own
 * page layout, no Post page template): checklists ask for mobile number and company too.
 */
const DOWNLOAD_COLLECTIONS = {
  posts: { needsPhoneAndCompany: false },
  checklists: { needsPhoneAndCompany: true },
  'data-sheets': { needsPhoneAndCompany: false },
} as const

type SpamCheck = (payload: Payload, form: string) => Promise<Response | null>

async function download(body: Record<string, unknown>, ip: string, times: number[], now: number, spam: SpamCheck): Promise<Response> {
  const entry = {
    name: text(body.name, 120),
    email: text(body.email, 160),
    // Whitepaper form: mobile number and company too (required there).
    phone: text(body.phone, 40) || undefined,
    organization: text(body.organization, 160) || undefined,
    form: text(body.form, 80) || 'Download form',
    page: text(body.page, 200),
    pageUrl: text(body.pageUrl, 500),
    consent: true,
  }
  if (!entry.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email)) {
    return Response.json({ ok: false, error: 'Please fill in all the required fields.' }, { status: 400 })
  }
  const postId = Number(body.postId)
  if (!Number.isInteger(postId)) return Response.json({ ok: false, error: 'Please reload the page and try again.' }, { status: 400 })

  const collection = (typeof body.collection === 'string' && body.collection in DOWNLOAD_COLLECTIONS ? body.collection : 'posts') as keyof typeof DOWNLOAD_COLLECTIONS
  const payload = await getPayload({ config })
  const post = (await payload
    .find({ collection, where: { and: [{ id: { equals: postId } }, { _status: { equals: 'published' } }] }, depth: 1, limit: 1, overrideAccess: true })
    .then((r) => r.docs[0])
    .catch(() => null)) as Record<string, unknown> | null
  const fileUrl = DOWNLOAD_FILES.map((f) => post?.[f] as { url?: string | null } | number | null | undefined)
    .map((m) => (m && typeof m === 'object' ? m.url : null))
    .find((v): v is string => typeof v === 'string' && v.length > 0)
  const url = fileUrl ?? DOWNLOAD_FIELDS.map((f) => post?.[f]).find((v): v is string => typeof v === 'string' && v.length > 0)
  if (!post || !url) return Response.json({ ok: false, error: 'This download is not available.' }, { status: 404 })

  if (collection !== 'posts') {
    if (DOWNLOAD_COLLECTIONS[collection].needsPhoneAndCompany && (!entry.phone || !entry.organization)) {
      return Response.json({ ok: false, error: 'Please fill in all the required fields.' }, { status: 400 })
    }
    const refused = await spam(payload, entry.form)
    if (refused) return refused
    recent.set(ip, [...times, now])
    await saveDownload(payload, entry)
    return Response.json({ ok: true, url })
  }

  // The rules come from the post's Post page template, not from the browser.
  const categories = ((post.categories as unknown[]) ?? []).map((c) => (c && typeof c === 'object' ? (c as { id: number }).id : c)).filter((c): c is number => typeof c === 'number')
  const template = await getSingleTemplate(categories)
  if (template?.layout === 'whitepaper' && (!entry.phone || !entry.organization)) {
    return Response.json({ ok: false, error: 'Please fill in all the required fields.' }, { status: 400 })
  }
  // Personal email addresses: refused by saveFormEntry, as on every form (src/lib/forms/businessEmail.ts).

  const refused = await spam(payload, entry.form)
  if (refused) return refused
  recent.set(ip, [...times, now])
  await saveDownload(payload, entry)
  return Response.json({ ok: true, url })
}

type DownloadEntry = { name: string; email: string; phone?: string; organization?: string; form: string; page: string; pageUrl: string; consent: boolean }

const saveDownload = (payload: Awaited<ReturnType<typeof getPayload>>, { form, page, pageUrl, ...values }: DownloadEntry) =>
  saveFormEntry(payload, form, values, { page, pageUrl })

/** A personal email address (or other refused input) is answered with { ok: false, error }. */
export const POST = withFormErrors(handlePost)
