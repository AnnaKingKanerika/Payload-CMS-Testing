import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionBeforeValidateHook } from 'payload'
import { APIError } from 'payload'
import { sql } from '@payloadcms/db-postgres'

/**
 * Hooks of Payload Form → Submissions (src/plugins/index.ts).
 *
 * reCAPTCHA (v3, invisible): a form with "Protect with reCAPTCHA" ticked (the default) must come
 * with a token from the website, sent in the x-recaptcha-token header (src/components/site/
 * FormBuilderForm.tsx). Google checks it with RECAPTCHA_SECRET_KEY; a score under
 * RECAPTCHA_MIN_SCORE (default 0.5) is refused as spam. Without the keys set (NEXT_PUBLIC_RECAPTCHA_SITE_KEY
 * and RECAPTCHA_SECRET_KEY in Vercel) nothing is checked. Only website submits (REST, not signed
 * in) are checked: the site's own forms save through the server (src/lib/forms/saveEntry.ts).
 */
export const checkRecaptcha: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || req.user || req.payloadAPI !== 'REST') return data
  const secret = process.env.RECAPTCHA_SECRET_KEY
  if (!secret || !process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) return data
  const formId = data?.form && typeof data.form === 'object' ? (data.form as { id: number }).id : data?.form
  if (!formId) return data
  const form = (await req.payload.findByID({ collection: 'forms', id: formId as number, depth: 0, req, overrideAccess: true }).catch(() => null)) as
    | { recaptcha?: boolean | null }
    | null
  if (!form || form.recaptcha === false) return data

  const token = req.headers.get('x-recaptcha-token')
  if (!token) throw new APIError('Please reload the page and try again (spam check missing).', 400, undefined, true)
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
  const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
  })
    .then((r) => r.json() as Promise<{ success?: boolean; score?: number; action?: string }>)
    .catch(() => null)
  // Google not reachable: let the entry in rather than lose a real lead.
  if (!res) return data
  const min = Number(process.env.RECAPTCHA_MIN_SCORE ?? 0.5)
  if (!res.success || (typeof res.score === 'number' && res.score < min)) {
    req.payload.logger.warn({ msg: `Form ${formId}: submission refused by reCAPTCHA (score ${res.score ?? 'none'})` })
    throw new APIError('Your message could not be sent: it looked automated. Please try again.', 400, undefined, true)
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
