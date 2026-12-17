import config from '@payload-config'
import { getPayload } from 'payload'

import { MIGRATION_ROI_EMAILS } from '@/lib/forms/roiEmails'
import { FormInputError } from '@/lib/forms/businessEmail'
import { CONSENT_MESSAGE, consentGiven } from '@/lib/forms/consent'
import { saveFormEntry } from '@/lib/forms/saveEntry'
import { siteFormRecaptchaError, siteFormToken } from '@/lib/forms/recaptcha'

/**
 * The ROI calculators migrated from WordPress (FLIP Migration, AP Automation, AI Strategy, Data Analytics, Agentic AI)
 * post the visitor's details and results to WordPress's /wp-admin/admin-ajax.php?action=…, which
 * emailed the team. Here each entry is saved in Payload Form → Submissions under the calculator's
 * form (created in All Forms on its first entry; its notification emails are set there), and the
 * reply has WordPress's shape ({ success, data }) — two calculators show the results only after it.
 * The AI Maturity Assessment posts the same way, as form data with the action in the body
 * (WordPress's own style); its PDF report (pdf_data) is not kept: the visitor downloads it.
 * Plain checks: known actions only, limited fields and lengths, a few posts per minute per address,
 * a hidden trap field (x-kc-trap: no reply, nothing saved) and reCAPTCHA when it is set up and on for
 * the form in All Forms (both sent by src/lib/forms/ajaxGuard.ts), and the consent box ticked (ajaxGuard.ts
 * adds it to the calculator's form and sends x-kc-consent; src/lib/forms/consent.ts).
 */
const FORMS: Record<string, string> = {
  send_roi_alert: 'ROI Calculator – FLIP Migration',
  send_flip_ap_roi_alert: 'ROI Calculator – FLIP AP Automation',
  send_ai_roi_alert: 'ROI Calculator – AI Strategy',
  send_data_analytics_roi_alert: 'ROI Calculator – Data Analytics',
  send_agentic_ai_roi_alert: 'ROI Calculator – Agentic AI',
  send_maturity_pdf: 'AI Maturity Assessment',
}

/** Fields that are not saved: the action itself, the maturity report's PDF (base64, up to 4 MB) and the spam checks' fields. */
const SKIP = new Set(['action', 'pdf_data', 'kc_hp', 'kc_consent', 'consent', 'recaptchaToken'])

/** The page name an entry shows, and the reply to the visitor. */
const pageName = (formTitle: string) => (formTitle.startsWith('ROI Calculator – ') ? formTitle.replace('ROI Calculator – ', '') + ' ROI Calculator' : formTitle)
const THANKS: Record<string, string> = { send_maturity_pdf: 'Thank you! Your report is on its way.' }

/** Settings of a calculator's form when it is created: its emails (as WordPress sent them). */
const FORM_DEFAULTS: Record<string, Record<string, unknown>> = {
  send_roi_alert: { emails: MIGRATION_ROI_EMAILS },
}

const recent = new Map<string, number[]>()
const LIMIT = 5
const WINDOW_MS = 60_000

const fail = (message: string, status: number) => Response.json({ success: false, data: { message } }, { status })

/** A value as text: numbers and yes/no as written, lists and objects as short JSON. */
function asText(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v.trim().slice(0, 2000)
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  try {
    return JSON.stringify(v).slice(0, 2000)
  } catch {
    return ''
  }
}

export async function POST(request: Request): Promise<Response> {
  const type = request.headers.get('content-type') ?? ''
  const isForm = /multipart\/form-data|application\/x-www-form-urlencoded/i.test(type)
  const queryAction = new URL(request.url).searchParams.get('action') ?? ''
  // A JSON post names its action in the address; a form post may name it in the body.
  if (!isForm && !FORMS[queryAction]) return fail('Unknown request.', 400)

  let body: Record<string, unknown>
  try {
    if (isForm) {
      body = {}
      for (const [k, v] of (await request.formData()).entries()) if (typeof v === 'string') body[k] = v
    } else {
      const parsed = await request.json()
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
      body = parsed as Record<string, unknown>
    }
  } catch {
    return fail('Please fill in the form again.', 400)
  }
  const action = queryAction || (typeof body.action === 'string' ? body.action : '')
  const formTitle = FORMS[action]
  if (!formTitle) return fail('Unknown request.', 400)
  // The hidden trap was filled in: a bot. No reply, nothing saved.
  if (request.headers.get('x-kc-trap')) return new Response(null, { status: 204 })

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  if (times.length >= LIMIT) return fail('Too many requests in a short time. Please try again in a minute.', 429)

  const values: Record<string, string> = {}
  for (const [k, v] of Object.entries(body).slice(0, 60)) {
    if (SKIP.has(k)) continue
    const key = k.replace(/[^\w-]/g, '').slice(0, 60)
    const value = asText(v)
    if (key && value) values[key] = value
  }
  const name = values.name || values.full_name || values.fullName
  const email = values.email || values.business_email || values.businessEmail
  if (!name) return fail('Please enter your name.', 400)
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid business email address.', 400)
  if (request.headers.get('x-kc-consent') !== '1' && !consentGiven(body.consent) && !consentGiven(body.kc_consent)) return fail(CONSENT_MESSAGE, 400)

  times.push(now)
  recent.set(ip, times)
  const pageUrl = (values.page_url || request.headers.get('referer') || '').slice(0, 500)
  // The emails greet the visitor by first name ("there" without one, as WordPress did).
  const first_name = name.split(/\s+/)[0] || 'there'
  try {
    const payload = await getPayload({ config })
    const spamError = await siteFormRecaptchaError(payload, formTitle, siteFormToken(request, body), ip === 'local' ? undefined : ip)
    if (spamError) return fail(spamError, 400)
    await saveFormEntry(
      payload,
      formTitle,
      { name, email, first_name, ...values, page_url: pageUrl, consent: true },
      { page: pageName(formTitle), pageUrl, formDefaults: FORM_DEFAULTS[action] },
    )
  } catch (err) {
    // A personal email address: the calculator shows the message (src/lib/forms/businessEmail.ts).
    if (err instanceof FormInputError) return fail(err.message, 400)
    console.error('ROI calculator entry not saved:', err)
    return fail('Your request could not be sent. Please try again.', 500)
  }
  return Response.json({ success: true, data: { message: THANKS[action] ?? 'Thank you! Your ROI results are ready.' } })
}
