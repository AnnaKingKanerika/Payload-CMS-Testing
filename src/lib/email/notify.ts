import { sql } from '@payloadcms/db-postgres'
import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'

import { EMAIL_SETTINGS_SLUG } from '../../globals/EmailSettings'
import { getSmtpConfig } from './adapter'

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const LABELS: Record<string, string> = {
  utm_source: 'UTM Source',
  utm_medium: 'UTM Medium',
  utm_campaign: 'UTM Campaign',
  utm_term: 'UTM Term',
  utm_content: 'UTM Content',
  gclid: 'GCLID',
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
}

/**
 * After a new form submission (Payload Form → Submissions): emails the people in Settings → Email,
 * unless the form has its own emails (Form Builder sends those itself) or notifications are off.
 * A failed email never fails the submission: it is logged instead.
 */
export const notifyOnSubmission: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  // context.skipNotify: bulk imports (e.g. the WordPress submissions) send no emails.
  if (operation !== 'create' || req.context?.skipNotify) return doc
  const log = (status: ActionLogEntry['status'], message: string) => logAction(req, doc.id, doc.actionsLog, { action: 'Email notification', status, message })
  if (!(await getSmtpConfig(req.payload))) {
    await log('skipped', 'Not sent: email (SMTP) is not set up yet.')
    return doc
  }
  try {
    const { payload } = req
    const settings = (await payload.findGlobal({ slug: EMAIL_SETTINGS_SLUG, depth: 0, req, overrideAccess: true })) as {
      notifyOnSubmission?: boolean | null
      recipients?: string | null
      subjectPrefix?: string | null
    }
    const to = (settings.recipients ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (settings.notifyOnSubmission === false) {
      await log('skipped', 'Not sent: notifications are off in Settings → Email.')
      return doc
    }
    if (!to.length) {
      await log('skipped', 'Not sent: no recipients in Settings → Email.')
      return doc
    }

    const formId = typeof doc.form === 'object' ? doc.form?.id : doc.form
    const form = formId ? await payload.findByID({ collection: 'forms', id: formId, depth: 0, req, overrideAccess: true }).catch(() => null) : null
    if ((form as { emails?: unknown[] } | null)?.emails?.length) {
      await log('success', "Sent by the form's own email settings (All Forms → Emails).")
      return doc
    }
    const formTitle = (form as { title?: string } | null)?.title ?? 'Website form'

    const labels = new Map(((form as { fields?: { name?: string; label?: string }[] } | null)?.fields ?? []).map((f) => [f.name, f.label]))
    const answers = ((doc.submissionData ?? []) as { field: string; value: string }[]).map((a) => [labels.get(a.field) || a.field, a.value] as const)
    const tracking = Object.entries((doc.tracking ?? {}) as Record<string, string | null>).filter(([, v]) => v)
    const rows = [
      ...answers,
      ...(doc.page ? [['Page', doc.page] as const] : []),
      ...(doc.pageUrl ? [['Page URL', doc.pageUrl] as const] : []),
      ...tracking.map(([k, v]) => [LABELS[k] ?? k, v] as const),
    ]
    const site = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || ''
    const adminUrl = site ? `${site.replace(/\/$/, '')}/admin/collections/form-entries/${doc.id}` : ''
    const subject = `${settings.subjectPrefix?.trim() ? settings.subjectPrefix.trim() + ' ' : ''}New ${formTitle} submission${doc.name ? ` from ${doc.name}` : ''}`

    await payload.sendEmail({
      to,
      subject,
      // Reply goes straight to the person who filled in the form.
      replyTo: typeof doc.email === 'string' && doc.email ? doc.email : undefined,
      text: [`New submission: ${formTitle}`, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', adminUrl ? `Open in the CMS: ${adminUrl}` : ''].join('\n'),
      html: `<p style="font:15px/1.5 Arial,sans-serif">New submission: <strong>${esc(formTitle)}</strong></p>
<table cellpadding="6" style="border-collapse:collapse;font:14px/1.4 Arial,sans-serif">${rows
        .map(([k, v]) => `<tr><td style="border:1px solid #ddd;background:#f6f7f7;font-weight:bold;vertical-align:top">${esc(k)}</td><td style="border:1px solid #ddd;white-space:pre-wrap">${esc(v)}</td></tr>`)
        .join('')}</table>${adminUrl ? `<p style="font:14px Arial,sans-serif"><a href="${esc(adminUrl)}">Open in the CMS</a></p>` : ''}`,
    })
    await log('success', `Sent to ${to.length} recipient${to.length > 1 ? 's' : ''}.`)
  } catch (e) {
    req.payload.logger.error({ msg: 'Form notification email failed', err: e instanceof Error ? e.message : String(e) })
    await log('failed', `Failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300))
  }
  return doc
}
