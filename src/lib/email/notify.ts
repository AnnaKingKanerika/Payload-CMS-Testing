import { sql } from '@payloadcms/db-postgres'
import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'

import { EMAIL_SETTINGS_SLUG } from '../../globals/EmailSettings'
import { getSmtpConfig } from './adapter'
import { addressList, type EmailVars, fillHtml, fillText, htmlLine } from './formEmail'

const LABELS: Record<string, string> = {
  utm_source: 'UTM Source',
  utm_medium: 'UTM Medium',
  utm_campaign: 'UTM Campaign',
  utm_term: 'UTM Term',
  utm_content: 'UTM Content',
  gclid: 'GCLID',
}

/** Answers the site adds itself: shown once, at the bottom (Date, Time, Page URL), not as answers. */
const SKIP = new Set(['page_title', 'page_url', 'submitted_at', 'form_topic', 'g-recaptcha-response'])

/**
 * The email the sales team gets, written like kanerika.com's WordPress one:
 *   Subject: Contact Request from website {page title} page
 *   Name: … / Email: … / the other answers
 *   ---
 *   Date / Time / Page URL (with its ?utm_… / gclid, as the visitor opened it)
 * Nothing about the CMS or who set it up; empty answers, honeypots and unnamed consent boxes are left out.
 */
export function buildNotification(input: {
  formTitle: string
  fields: { name?: string; label?: string; blockType?: string }[]
  answers: { field: string; value: string }[]
  page?: string | null
  pageUrl?: string | null
  tracking?: Record<string, string | null>
  at: Date
  timeZone: string
  /** The form's Admin settings (All Forms → Admin): subject, message and meta data lines. */
  admin?: { subject?: string | null; message?: string | null; metadata?: string[] | null } | null
}) {
  const byName = new Map(input.fields.map((f) => [f.name, f]))
  const answer = (name: string) => input.answers.find((a) => a.field === name)?.value
  const page = (input.page || answer('page_title') || '').trim()
  const pageUrl = (input.pageUrl || answer('page_url') || '').trim()

  const rows: [string, string][] = []
  for (const a of input.answers) {
    const f = byName.get(a.field)
    const value = String(a.value ?? '').trim()
    if (!value || SKIP.has(a.field) || f?.blockType === 'honeypot') continue
    // An unnamed box (e.g. "field_4bb6279: on") is a consent tick, not something to read.
    if (!f?.label && /^field_[0-9a-f]+$/i.test(a.field)) continue
    const label = f?.label || a.field.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
    rows.push([label, value === 'on' || value === 'true' ? 'Yes' : value])
  }
  // Campaign details the page address does not already carry.
  for (const [k, v] of Object.entries(input.tracking ?? {})) {
    if (v && !pageUrl.includes(`${k}=`)) rows.push([LABELS[k] ?? k, v])
  }

  let tz = input.timeZone
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
  } catch {
    tz = 'UTC'
  }
  const date = input.at.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: tz })
  const time = input.at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).toLowerCase()

  const vars: EmailVars = {
    answers: Object.fromEntries(input.answers.map((a) => [a.field, String(a.value ?? '')])),
    rows,
    page_title: page,
    page_url: pageUrl,
    form_title: input.formTitle,
    date,
    time,
  }
  const admin = input.admin ?? {}
  const subject = admin.subject?.trim()
    ? fillText(admin.subject, vars).replace(/\s+/g, ' ').trim()
    : page
      ? `Contact Request from website ${page} page`
      : `Contact Request from website (${input.formTitle})`
  const meta = admin.metadata ?? ['date', 'time', 'page_url']
  const footer: [string, string][] = [
    ...(meta.includes('date') ? ([['Date', date]] as [string, string][]) : []),
    ...(meta.includes('time') ? ([['Time', time]] as [string, string][]) : []),
    ...(meta.includes('page_url') && pageUrl ? ([['Page URL', pageUrl]] as [string, string][]) : []),
  ]
  const body = admin.message?.trim() ? admin.message : '{{all_fields}}'
  const foot = footer.length ? ['', '---', '', ...footer.map(([k, v]) => `${k}: ${v}`)] : []
  const text = [fillText(body, vars), ...foot].join('\n')
  const html = `<div style="font:14px/1.6 Arial,sans-serif;color:#222">${fillHtml(body, vars)}${footer.length ? `<br>---<br><br>${footer.map(([k, v]) => htmlLine(k, v)).join('')}` : ''}</div>`
  return { subject, text, html, vars }
}

/** A form's email settings (All Forms → Admin, Customer, More email notifications). */
type FormEmailSettings = {
  title?: string
  fields?: { name?: string; label?: string; blockType?: string }[]
  emails?: { emailTo?: string | null }[] | null
  adminEmail?: { to?: string | null; cc?: string | null; bcc?: string | null; replyTo?: string | null; subject?: string | null; message?: string | null; metadata?: string[] | null } | null
  customerEmail?: { enabled?: boolean | null; to?: string | null; cc?: string | null; bcc?: string | null; replyTo?: string | null; subject?: string | null; message?: string | null } | null
}

/** One line of a submission's "Actions Log" (shown under the answers, like Elementor's). */
export type ActionLogEntry = { action: string; status: 'success' | 'failed' | 'skipped'; at: string; message?: string }

/**
 * Adds a line to a submission's Actions Log. Written straight to its column: submissions cannot be
 * edited (update access is off) and this must not run the collection's hooks again.
 */
export async function logAction(req: PayloadRequest, id: number | string, current: unknown, entry: Omit<ActionLogEntry, 'at'>) {
  const log = [...(Array.isArray(current) ? (current as ActionLogEntry[]) : []), { ...entry, at: new Date().toISOString() }]
  try {
    // Inside the submission's own transaction (the new row is not committed yet), as Payload's adapter does.
    type Exec = { execute: (q: unknown) => Promise<unknown> }
    const adapter = req.payload.db as unknown as { drizzle: Exec; sessions?: Record<string, { db: Exec }> }
    const tx = req.transactionID ? adapter.sessions?.[String(await req.transactionID)]?.db : undefined
    await (tx ?? adapter.drizzle).execute(sql`update form_entries set actions_log = ${JSON.stringify(log)}::jsonb where id = ${Number(id)}`)
  } catch (e) {
    req.payload.logger.warn({ msg: 'Could not write the Actions Log', err: e instanceof Error ? e.message : String(e) })
  }
  return log
}

/**
 * After a new form submission (Payload Form → Submissions): emails the people in Settings → Email SMTP,
 * unless the form has its own emails (Form Builder sends those itself) or notifications are off.
 * A failed email never fails the submission: it is logged instead.
 */
export const notifyOnSubmission: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  // context.skipNotify: bulk imports (e.g. the WordPress submissions) send no emails.
  if (operation !== 'create' || req.context?.skipNotify) return doc
  // Lines are added one after another (confirmation email, then team notification).
  let actions: unknown = doc.actionsLog
  const addLog = async (action: string, status: ActionLogEntry['status'], message: string) => {
    actions = await logAction(req, doc.id, actions, { action, status, message })
  }
  const log = (status: ActionLogEntry['status'], message: string) => addLog('Email notification', status, message)
  if (!(await getSmtpConfig(req.payload))) {
    await log('skipped', 'Not sent: email (SMTP) is not set up yet.')
    return doc
  }
  try {
    const { payload } = req
    const settings = (await payload.findGlobal({ slug: EMAIL_SETTINGS_SLUG, depth: 0, req, overrideAccess: true })) as {
      notifyOnSubmission?: boolean | null
      recipients?: string | null
    }
    const formId = typeof doc.form === 'object' ? doc.form?.id : doc.form
    const form = (formId ? await payload.findByID({ collection: 'forms', id: formId, depth: 0, req, overrideAccess: true }).catch(() => null) : null) as FormEmailSettings | null
    const general = (await payload.findGlobal({ slug: 'general-settings', depth: 0, req, overrideAccess: true }).catch(() => null)) as { timezone?: string | null } | null
    const built = buildNotification({
      formTitle: form?.title ?? 'Website form',
      fields: form?.fields ?? [],
      answers: (doc.submissionData ?? []) as { field: string; value: string }[],
      page: doc.page,
      pageUrl: doc.pageUrl,
      tracking: (doc.tracking ?? {}) as Record<string, string | null>,
      at: new Date(doc.createdAt || Date.now()),
      timeZone: general?.timezone || 'UTC',
      admin: form?.adminEmail,
    })
    const visitor = typeof doc.email === 'string' && doc.email ? doc.email : undefined

    // The visitor's confirmation email (All Forms → Customer), when ticked.
    const customer = form?.customerEmail
    if (customer?.enabled) {
      const logCustomer = (status: ActionLogEntry['status'], message: string) => addLog('Confirmation email', status, message)
      const custTo = addressList(customer.to || '{{email}}', built.vars)
      if (!custTo.length) await logCustomer('skipped', 'Not sent: no visitor email address in the answers.')
      else {
        try {
          await payload.sendEmail({
            to: custTo,
            cc: addressList(customer.cc, built.vars),
            bcc: addressList(customer.bcc, built.vars),
            replyTo: addressList(customer.replyTo, built.vars)[0],
            subject: fillText(customer.subject || 'Thank You for Reaching out to Kanerika', built.vars).replace(/\s+/g, ' ').trim(),
            text: fillText(customer.message ?? '', built.vars),
            html: `<div style="font:14px/1.6 Arial,sans-serif;color:#222">${fillHtml(customer.message ?? '', built.vars)}</div>`,
          })
          await logCustomer('success', `Sent to ${custTo.join(', ')}.`)
        } catch (e) {
          await logCustomer('failed', `Failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300))
        }
      }
    }

    if (settings.notifyOnSubmission === false) {
      await log('skipped', 'Not sent: notifications are off in Settings → Email SMTP.')
      return doc
    }
    // A form email to a fixed address (More email notifications) replaces this notification.
    // Emails to the visitor ({{field}} address, e.g. an e-book autoresponder) don't.
    const emails = form?.emails ?? []
    if (emails.some((e) => (e.emailTo ?? '').trim() && !(e.emailTo ?? '').includes('{{'))) {
      await log('success', "Sent by the form's own email settings (More email notifications).")
      return doc
    }
    const admin = form?.adminEmail
    const formTo = addressList(admin?.to, built.vars)
    const to = formTo.length
      ? formTo
      : (settings.recipients ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
    if (!to.length) {
      await log('skipped', 'Not sent: no recipients (All Forms → Admin, or Settings → Email SMTP).')
      return doc
    }
    const { subject, text, html } = built
    await payload.sendEmail({
      to,
      cc: addressList(admin?.cc, built.vars),
      bcc: addressList(admin?.bcc, built.vars),
      subject,
      // Reply goes straight to the person who filled in the form, unless the form says otherwise.
      replyTo: addressList(admin?.replyTo, built.vars)[0] ?? visitor,
      text,
      html,
    })
    await log('success', `Sent to ${to.length} recipient${to.length > 1 ? 's' : ''}.`)
  } catch (e) {
    req.payload.logger.error({ msg: 'Form notification email failed', err: e instanceof Error ? e.message : String(e) })
    await log('failed', `Failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300))
  }
  return doc
}
