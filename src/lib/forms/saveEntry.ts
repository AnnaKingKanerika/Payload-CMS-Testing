import type { Payload } from 'payload'

import { FORM_ENTRIES_SLUG } from '@/plugins'

import { BUSINESS_EMAIL_MESSAGE, FormInputError, hasFreeMail } from './businessEmail'
import { CONSENT_FIELD, CONSENT_MESSAGE, consentGiven } from './consent'
import { placeholderFor } from './placeholders'

/**
 * Every website form saves its answers here: a Form Builder entry (Payload Form → Submissions) of
 * the form with that name (Payload Form → All Forms). The site's own forms (Get Started, Newsletter,
 * downloads, Request, Webinar) keep their design and checks; a form missing in All Forms is created
 * on its first entry, with the fields it sends, so editors can add notification emails to it.
 */

type Kind = 'text' | 'email' | 'textarea' | 'checkbox' | 'phone' | 'select' | 'number'

/** Field names the site's forms send, with their label and Form Builder field type. */
const FIELDS: Record<string, { label: string; type: Kind }> = {
  name: { label: 'Full Name', type: 'text' },
  email: { label: 'Email', type: 'email' },
  phone: { label: 'Phone', type: 'phone' },
  organization: { label: 'Organization', type: 'text' },
  designation: { label: 'Designation', type: 'text' },
  requirement: { label: 'Requirement', type: 'text' },
  // The webinar form's dropdowns (the choices come from each webinar).
  date: { label: 'Date', type: 'select' },
  time: { label: 'Time', type: 'select' },
  postal_code: { label: 'Postal Code', type: 'number' },
  message: { label: 'Message', type: 'textarea' },
  consent: { label: 'Agreed to marketing messages', type: 'checkbox' },
}

const TRACKING_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'] as const
export type Tracking = Partial<Record<(typeof TRACKING_KEYS)[number], string>>

const formIds = new Map<string, number>()

const confirmation = {
  root: {
    type: 'root',
    version: 1,
    direction: null,
    format: '',
    indent: 0,
    children: [
      {
        type: 'paragraph',
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        textFormat: 0,
        children: [{ type: 'text', version: 1, text: 'Thank you! We will get back to you shortly.', format: 0, mode: 'normal', style: '', detail: 0 }],
      },
    ],
  },
}

/**
 * The id of the form with this title, created (with these fields) when it does not exist yet.
 * `defaults`: more settings for a form created here (e.g. its emails); an existing form is left as editors set it.
 */
export async function ensureForm(payload: Payload, title: string, fieldNames: string[], defaults: Record<string, unknown> = {}): Promise<number> {
  const cached = formIds.get(title)
  if (cached) return cached
  const { docs } = await payload.find({ collection: 'forms', where: { title: { equals: title } }, depth: 0, limit: 1, overrideAccess: true })
  let id = docs[0]?.id as number | undefined
  if (!id) {
    const fields = fieldNames
      .filter((n) => FIELDS[n])
      .map((n) => ({
        blockType: FIELDS[n].type,
        name: n,
        label: FIELDS[n].label,
        required: n === 'name' || n === 'email',
        width: 100,
        ...(FIELDS[n].type === 'checkbox' ? {} : { placeholder: placeholderFor({ name: n, label: FIELDS[n].label, blockType: FIELDS[n].type }) }),
      }))
    const created = await payload.create({
      collection: 'forms',
      data: { title, fields, submitButtonLabel: 'Submit', confirmationType: 'message', confirmationMessage: confirmation, ...defaults } as never,
      overrideAccess: true,
    })
    id = created.id as number
  }
  formIds.set(title, id)
  return id
}

/**
 * Saves one website form entry. `values`: the answers by field name (empty ones are skipped);
 * `meta`: the page it was sent from and the visit's campaign tracking.
 */
export async function saveFormEntry(
  payload: Payload,
  formTitle: string,
  values: Record<string, string | boolean | undefined | null>,
  /** anyEmail: not a website submit (moving old entries): skip the work-email and consent rules. */
  meta: { page?: string; pageUrl?: string; tracking?: Tracking; formDefaults?: Record<string, unknown>; anyEmail?: boolean } = {},
): Promise<number> {
  // Work emails only, on every form (src/lib/forms/businessEmail.ts).
  if (!meta.anyEmail && hasFreeMail(Object.entries(values))) throw new FormInputError(BUSINESS_EMAIL_MESSAGE)
  // The consent box ticked, on every form (src/lib/forms/consent.ts); saved as "Yes".
  if (consentGiven(values[CONSENT_FIELD])) values = { ...values, [CONSENT_FIELD]: true }
  else if (!meta.anyEmail) throw new FormInputError(CONSENT_MESSAGE)
  const answers = Object.entries(values)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .map(([field, v]) => ({ field, value: v === true ? 'Yes' : String(v) }))
  const form = await ensureForm(payload, formTitle, Object.keys(values), meta.formDefaults)
  const tracking = Object.fromEntries(TRACKING_KEYS.map((k) => [k, meta.tracking?.[k] || undefined]))
  const doc = await payload.create({
    collection: FORM_ENTRIES_SLUG,
    data: { form, submissionData: answers, page: meta.page || undefined, pageUrl: meta.pageUrl || undefined, tracking } as never,
    overrideAccess: true,
  })
  return doc.id as number
}
