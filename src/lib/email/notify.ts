import type { CollectionAfterChangeHook } from 'payload'

import { EMAIL_SETTINGS_SLUG } from '../../globals/EmailSettings'
import { smtpConfigured } from './adapter'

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

/**
 * After a new form submission (Payload Form → Submissions): emails the people in Settings → Email,
 * unless the form has its own emails (Form Builder sends those itself) or notifications are off.
 * A failed email never fails the submission: it is logged instead.
 */
export const notifyOnSubmission: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== 'create' || !smtpConfigured()) return doc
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
    if (settings.notifyOnSubmission === false || !to.length) return doc

    const formId = typeof doc.form === 'object' ? doc.form?.id : doc.form
    const form = formId ? await payload.findByID({ collection: 'forms', id: formId, depth: 0, req, overrideAccess: true }).catch(() => null) : null
    if ((form as { emails?: unknown[] } | null)?.emails?.length) return doc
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
  } catch (e) {
    req.payload.logger.error({ msg: 'Form notification email failed', err: e instanceof Error ? e.message : String(e) })
  }
  return doc
}
