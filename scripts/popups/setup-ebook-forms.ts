/**
 * The three e-book popups' forms in Payload Form → All Forms, set up as on kanerika.com (Elementor
 * popup templates 91378, 89875, 54080, read from wp-exports/elementor-templates):
 *  - the form's fields and its thank-you message;
 *  - "Data Analytics Service Popup": opens the whitepaper PDF after sending (Elementor "Redirect");
 *  - with --emails: the "Here's Your eBook" email to the visitor (Elementor "Email 2"), with the PDF
 *    link. The sales team's notification is the site's own (src/lib/email/notify.ts), not set here.
 * A form that already exists keeps everything an editor set; only missing parts are filled in.
 *
 *   npx tsx scripts/popups/setup-ebook-forms.ts [--dry] [--emails]
 */
import 'dotenv/config'

import fs from 'node:fs'

import config from '@payload-config'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'

const DRY = process.argv.includes('--dry')
const EMAILS = process.argv.includes('--emails')
const TEMPLATES = [91378, 89875, 54080]
/** The PDF opened after sending, on this site (Media). */
const REDIRECT: Record<string, string> = {
  'Data Analytics Service Popup': '/api/media/file/Data-Analytics-Whitepaper_Microsoft-Fabric.pdf',
}

type ElNode = { widgetType?: string; settings?: Record<string, unknown>; elements?: ElNode[] }
type ElField = { custom_id: string; field_type?: string; field_label?: string; placeholder?: string; required?: string; width?: string; acceptance_text?: string }

const formOf = (tid: number) => {
  const t = JSON.parse(fs.readFileSync(`wp-exports/elementor-templates/tpl-${tid}.json`, 'utf8'))
  let found: Record<string, unknown> | null = null
  ;(function go(ns: ElNode[] | undefined) {
    for (const n of ns ?? []) {
      if (n.widgetType === 'form') found = n.settings ?? null
      go(n.elements)
    }
  })(JSON.parse(t.meta._elementor_data))
  if (!found) throw new Error(`no form in Elementor template ${tid}`)
  return found as Record<string, unknown>
}

/** Elementor's [field id="x"] → Form Builder's {{x}}. */
const placeholders = (s: string) => s.replace(/\[field id=\\?"([^"\\]+)\\?"\]/g, '{{$1}}')
const strip = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.default({ config: payload.config })
const lexical = (html: string) => convertHTMLToLexical({ editorConfig, html, JSDOM })

for (const tid of TEMPLATES) {
  const s = formOf(tid)
  const title = String(s.form_name)
  const fields = ((s.form_fields as ElField[]) ?? [])
    .filter((f) => !['recaptcha_v3', 'recaptcha', 'honeypot', 'hidden'].includes(f.field_type ?? 'text'))
    .map((f) => {
      const type = f.field_type ?? 'text'
      const blockType = type === 'acceptance' ? 'checkbox' : type === 'email' ? 'email' : type === 'textarea' ? 'textarea' : 'text'
      const label = (blockType === 'checkbox' ? strip(f.acceptance_text ?? '') : '') || f.field_label || f.placeholder || f.custom_id
      return {
        blockType,
        name: f.custom_id,
        label,
        required: f.required === 'true' || f.required === 'yes',
        width: 100,
        ...(blockType === 'checkbox' ? {} : { placeholder: f.placeholder || undefined }),
      }
    })
  const success = String(s.success_message || 'Thank you! We will get back to you shortly.')
  const redirect = REDIRECT[title]
  const email = {
    emailTo: placeholders(String(s.email_to_2 ?? '')),
    emailFrom: 'Kanerika <marketing@kanerika.com>',
    replyTo: String(s.email_reply_to_2 || 'marketing@kanerika.com'),
    subject: placeholders(String(s.email_subject_2 ?? '')),
    message: lexical(placeholders(String(s.email_content_2 ?? ''))),
  }
  if (EMAILS && !/^\{\{\w+\}\}$/.test(email.emailTo)) throw new Error(`${title}: visitor email address is not a field (${email.emailTo})`)

  const existing = (await payload.find({ collection: 'forms', where: { title: { equals: title } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as
    | { id: number; fields?: unknown[]; emails?: { emailTo?: string }[]; confirmationType?: string; redirect?: { url?: string } }
    | undefined

  const plan: string[] = []
  const data: Record<string, unknown> = {}
  if (!existing) {
    Object.assign(data, {
      title,
      fields,
      submitButtonLabel: String(s.button_text || 'Submit'),
      confirmationType: redirect ? 'redirect' : 'message',
      confirmationMessage: lexical(`<p>${success}</p>`),
      ...(redirect ? { redirect: { type: 'custom', url: redirect } } : {}),
    })
    plan.push(`create with ${fields.length} fields (${fields.map((f) => f.name).join(', ')})`, redirect ? `opens ${redirect} after sending` : `shows "${success.trim()}"`)
  } else if (redirect && existing.confirmationType !== 'redirect') {
    Object.assign(data, { confirmationType: 'redirect', redirect: { type: 'custom', url: redirect } })
    plan.push(`opens ${redirect} after sending`)
  }
  if (EMAILS && !(existing?.emails ?? []).some((e) => e.emailTo === email.emailTo)) {
    data.emails = [...(existing?.emails ?? []), email]
    plan.push(`visitor email to ${email.emailTo}: "${email.subject}" (PDF: ${(String(s.email_content_2).match(/https?:[^"\s<]+\.pdf/) ?? ['none'])[0]})`)
  }

  const label = existing ? `#${existing.id} "${title}"` : `"${title}"`
  if (!plan.length) {
    console.log(`${label}: nothing to do`)
    continue
  }
  if (DRY) {
    console.log(`${label}: would ${plan.join('; ')}`)
    continue
  }
  const doc = existing
    ? await payload.update({ collection: 'forms', id: existing.id, data: data as never, overrideAccess: true })
    : await payload.create({ collection: 'forms', data: data as never, overrideAccess: true })
  console.log(`#${doc.id} "${title}": ${plan.join('; ')}`)
}
process.exit(0)
