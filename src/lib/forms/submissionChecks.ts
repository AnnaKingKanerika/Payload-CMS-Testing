import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionBeforeValidateHook } from 'payload'
import { APIError } from 'payload'
import { sql } from '@payloadcms/db-postgres'

import { BUSINESS_EMAIL_MESSAGE, isFreeMail, isPhone } from './businessEmail'
import { CONSENT_FIELD, CONSENT_MESSAGE, consentGiven, isConsentName } from './consent'
import { getRecaptchaConfig, verifyRecaptcha } from './recaptcha'

/**
 * Hooks of Payload Form → Submissions (src/plugins/index.ts).
 *
 * reCAPTCHA (v3, invisible): a form with "Protect with reCAPTCHA" ticked (the default) must come
 * with a token from the website, sent in the x-recaptcha-token header (src/components/site/
 * FormBuilderForm.tsx). Google checks it with the keys in Settings → Integrations (src/lib/forms/
 * recaptcha.ts); a score under the lowest score set there (default 0.5) is refused as spam. Without
 * keys nothing is checked. Only website submits (REST, not signed
 * in) are checked: the site's own forms save through the server (src/lib/forms/saveEntry.ts).
 */
export const checkRecaptcha: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || req.user || req.payloadAPI !== 'REST') return data
  const config = await getRecaptchaConfig(req.payload)
  if (!config) return data
  const formId = data?.form && typeof data.form === 'object' ? (data.form as { id: number }).id : data?.form
  if (!formId) return data
  const form = (await req.payload.findByID({ collection: 'forms', id: formId as number, depth: 0, req, overrideAccess: true }).catch(() => null)) as
    | { recaptcha?: boolean | null }
    | null
  if (!form || form.recaptcha === false) return data

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  const verdict = await verifyRecaptcha(config, req.headers.get('x-recaptcha-token'), ip)
  if (verdict.ok) return data
  if (verdict.reason === 'missing') throw new APIError('Please reload the page and try again (spam check missing).', 400, undefined, true)
  req.payload.logger.warn({ msg: `Form ${formId}: submission refused by reCAPTCHA (score ${verdict.score ?? 'none'})` })
  throw new APIError('Your message could not be sent: it looked automated. Please try again.', 400, undefined, true)
}

/**
 * Website submits of Form Builder forms (REST, not signed in):
 *   - Honeypot fields (Add Field → Honeypot): hidden from people, so an answer there means a bot:
 *     refused. Their (empty) answers are never saved. (The website's form, FormBuilderForm.tsx, does
 *     not even send a form whose trap is filled in.)
 *   - Work emails only, as on every form (src/lib/forms/businessEmail.ts).
 *   - The consent box ticked (src/lib/forms/consent.ts).
 * The site's own forms save through saveFormEntry, which does the email check itself.
 */
export const checkHoneypotAndEmail: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || !data) return data
  const formId = data.form && typeof data.form === 'object' ? (data.form as { id: number }).id : data.form
  const form = formId
    ? ((await req.payload.findByID({ collection: 'forms', id: formId as number, depth: 0, req, overrideAccess: true }).catch(() => null)) as {
        fields?: { blockType?: string; name?: string }[] | null
      } | null)
    : null
  const fields = form?.fields ?? []
  const traps = new Set(fields.filter((f) => f.blockType === 'honeypot' && f.name).map((f) => f.name!))
  const answers = (Array.isArray(data.submissionData) ? data.submissionData : []) as Answer[]
  const websiteSubmit = req.payloadAPI === 'REST' && !req.user

  if (traps.size) {
    if (websiteSubmit && answers.some((a) => traps.has(a.field) && String(a.value ?? '').trim())) {
      req.payload.logger.warn({ msg: `Form ${formId}: submission refused (honeypot filled in)` })
      throw new APIError('Your message could not be sent. Please try again.', 400, undefined, true)
    }
    data.submissionData = answers.filter((a) => !traps.has(a.field))
  }

  if (websiteSubmit) {
    const emailFields = new Set(fields.filter((f) => f.blockType === 'email' && f.name).map((f) => f.name!))
    if (answers.some((a) => (emailFields.has(a.field) || /mail/i.test(a.field)) && isFreeMail(a.value))) {
      throw new APIError(BUSINESS_EMAIL_MESSAGE, 400, undefined, true)
    }
    // Phone fields (Add Field → Phone): empty, or something that looks like a phone number.
    const phoneFields = new Set(fields.filter((f) => f.blockType === 'phone' && f.name).map((f) => f.name!))
    if (answers.some((a) => phoneFields.has(a.field) && String(a.value ?? '').trim() && !isPhone(a.value))) {
      throw new APIError('Please enter a valid phone number.', 400, undefined, true)
    }
    // The consent box, ticked (src/lib/forms/consent.ts): the form's own consent checkbox, else the
    // one the website adds ("consent"). Saved as "Yes", like the site's other forms.
    const own = fields.find((f) => f.blockType === 'checkbox' && isConsentName(f.name))?.name ?? CONSENT_FIELD
    const consent = answers.find((a) => a.field === own)
    if (!consent || !consentGiven(consent.value)) throw new APIError(CONSENT_MESSAGE, 400, undefined, true)
    if (own === CONSENT_FIELD) consent.value = 'Yes'
  }
  return data
}

type Answer = { field: string; value: string }

/** "5 Dec 2026, 14:32 UTC" */
export const submittedAt = (d = new Date()) =>
  `${d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })} UTC`

/**
 * Every new entry gets the page it was sent from and the date / time, as answers too, so they show
 * in the entry, the export, and emails ({{page_title}}, {{page_url}}, {{submitted_at}}).
 * The page URL is the one the website sent, or the browser's Referer.
 */
export const addSubmissionDetails: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const answers = (Array.isArray(data.submissionData) ? data.submissionData : []) as Answer[]
  const has = (field: string) => answers.some((a) => a.field === field)
  data.pageUrl ||= (answers.find((a) => a.field === 'page_url')?.value || req.headers?.get('referer') || '').slice(0, 500) || undefined
  data.page ||= answers.find((a) => a.field === 'page_title')?.value || undefined
  if (!has('page_title') && data.page) answers.push({ field: 'page_title', value: String(data.page).slice(0, 300) })
  if (!has('page_url') && data.pageUrl) answers.push({ field: 'page_url', value: String(data.pageUrl) })
  if (!has('submitted_at')) answers.push({ field: 'submitted_at', value: submittedAt() })
  data.submissionData = answers
  return data
}

/**
 * Every new entry keeps its form's title (Form column of Submissions): it stays when the form is
 * later deleted from All Forms. A name already given (e.g. a moved entry) is kept.
 */
export const fillFormName: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || data.formName) return data
  const formId = data?.form && typeof data.form === 'object' ? (data.form as { id: number }).id : data?.form
  if (!formId) return data
  const form = (await req.payload
    .findByID({ collection: 'forms', id: formId as number, depth: 0, req, overrideAccess: true, select: { title: true } as never })
    .catch(() => null)) as { title?: string } | null
  if (form?.title) data.formName = form.title.slice(0, 300)
  return data
}

/**
 * All Forms: a renamed form passes its new title to its entries' saved form name (Submissions'
 * Form column and filter), so the name stays the form's current one.
 */
export const syncEntryFormNames: CollectionAfterChangeHook = async ({ doc, operation, previousDoc, req }) => {
  if (operation !== 'update' || !doc?.title || doc.title === previousDoc?.title) return doc
  const db = (req.payload.db as unknown as { drizzle?: { execute: (q: unknown) => Promise<unknown> } }).drizzle
  if (db) await db.execute(sql`update form_entries set form_name = ${String(doc.title).slice(0, 300)} where form_id = ${doc.id}`)
  return doc
}
