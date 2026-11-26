/**
 * Imports the WordPress (Elementor) form submissions marked "keep" by classify-form-submissions.ts
 * into Payload Form → Submissions, with their original date, page and campaign tracking. One form per
 * Elementor form name (created when missing). No notification emails (context.skipNotify).
 * Safe to run again: an entry with the same form and the same date is skipped.
 *   npx tsx scripts/wp-import/import-form-submissions.ts wp-exports/cache/form-submissions-2026-11-26.json [--write]
 * Without --write it only reports what it would do.
 */
import 'dotenv/config'

import fs from 'fs'

import config from '@payload-config'
import { getPayload } from 'payload'

import { FORM_ENTRIES_SLUG } from '../../src/plugins'
import { ensureForm } from '../../src/lib/forms/saveEntry'

type Sub = {
  id: number
  created_at_gmt: string
  form?: { name?: string }
  fields: Record<string, string>
  verdict?: string
  actions_count?: number
  actions_succeeded_count?: number
}

/** Elementor field label → the field name the site's forms use (saveEntry.ts). */
const FIELD_MAP: [RegExp, string][] = [
  [/^(your name|full name|name|your_name|full_name|infogra_name)$/i, 'name'],
  [/mail/i, 'email'],
  [/phone|mobile|^field_(173431b|9722980|cf86618)$/i, 'phone'],
  [/^(organization name|org_name|company)/i, 'organization'],
  // Unlabelled Elementor fields that hold the job title.
  [/^(job_title|field_403bd22|field_91acbf9)$/i, 'designation'],
  [/requir|^reason_for_contact$/i, 'requirement'],
  [/^(how can we help you\??|message|enquiry)$/i, 'message'],
  [/^date$/i, 'date'],
  [/^time_slot$/i, 'time'],
  [/^field_b782dd0$/i, 'address'],
  [/^address$/i, 'service'],
]
/** Internal values with no meaning for the team. */
const DROP = /^(pdf_shortcode)$/i
const TRACKING: Record<string, string> = {
  'UTM Source': 'utm_source',
  'UTM Medium': 'utm_medium',
  'UTM Campaign': 'utm_campaign',
  'UTM Term': 'utm_term',
  'UTM Content': 'utm_content',
  GCLID: 'gclid',
}
const SKIP = new Set(['Form Name (ID)', 'Submission ID', 'Created At', 'Referrer', 'Page Title', 'Page URL'])
/** Elementor names whose form already exists here under another name. */
const FORM_ALIAS: Record<string, string> = { 'Write for us Form': 'Write for us' }

const slugKey = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

async function main() {
  const [file, flag] = process.argv.slice(2)
  const write = flag === '--write'
  const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { submissions: Sub[] }
  const keep = data.submissions.filter((s) => s.verdict === 'keep').sort((a, b) => a.created_at_gmt.localeCompare(b.created_at_gmt))
  const payload = await getPayload({ config })
  const db = (process.env.DATABASE_URL ?? '').replace(/^.*@([^/:]+).*$/, '$1')
  console.log(`${write ? 'WRITING to' : 'Dry run on'} ${db}: ${keep.length} submissions`)

  const byForm: Record<string, { add: number; skip: number }> = {}
  for (const s of keep) {
    const raw = (s.form?.name ?? 'Website form').replace(/\s+/g, ' ').trim()
    const title = FORM_ALIAS[raw] ?? raw
    const answers: { field: string; value: string }[] = []
    const tracking: Record<string, string> = {}
    for (const [label, value] of Object.entries(s.fields)) {
      if (SKIP.has(label) || DROP.test(label) || !String(value).trim()) continue
      if (TRACKING[label]) { tracking[TRACKING[label]] = value; continue }
      // Ticked checkboxes ("on"): the marketing-consent tick.
      if (String(value).trim() === 'on') {
        if (!answers.some((a) => a.field === 'consent')) answers.push({ field: 'consent', value: 'Yes' })
        continue
      }
      // Webinar / download forms send the title of the item as "page".
      if (label === 'page' && !s.fields['Page Title']) { s.fields['Page Title'] = value; continue }
      const name = FIELD_MAP.find(([re]) => re.test(label))?.[1] ?? slugKey(label)
      if (answers.some((a) => a.field === name)) continue
      answers.push({ field: name, value: String(value).replace(/\\r\\n|\\n/g, '\n').replace(/\\\//g, '/') })
    }
    const createdAt = new Date(`${s.created_at_gmt.replace(' ', 'T')}Z`).toISOString()
    const tally = (byForm[title] ??= { add: 0, skip: 0 })

    const formId = write ? await ensureForm(payload, title, answers.map((a) => a.field)) : undefined
    if (formId) {
      const dup = await payload.count({
        collection: FORM_ENTRIES_SLUG,
        where: { and: [{ form: { equals: formId } }, { createdAt: { equals: createdAt } }] },
        overrideAccess: true,
      })
      if (dup.totalDocs) { tally.skip++; continue }
    }
    tally.add++
    if (!write) continue
    await payload.create({
      collection: FORM_ENTRIES_SLUG,
      data: {
        form: formId,
        submissionData: answers,
        page: s.fields['Page Title'] || undefined,
        pageUrl: s.fields['Page URL'] || s.fields.Referrer || undefined,
        tracking,
        createdAt,
        updatedAt: createdAt,
        // Actions Log: where it came from, and how its emails went in WordPress.
        actionsLog: [
          {
            action: 'Imported from WordPress',
            status: 'success',
            at: new Date().toISOString(),
            message: `Elementor submission #${s.id}${s.actions_count ? ` · in WordPress ${s.actions_succeeded_count ?? 0} of ${s.actions_count} actions (emails) completed` : ''}.`,
          },
        ],
      } as never,
      context: { skipNotify: true },
      overrideAccess: true,
    })
  }
  for (const [f, t] of Object.entries(byForm).sort((a, b) => b[1].add - a[1].add)) console.log(String(t.add).padStart(4), 'add', t.skip ? `(${t.skip} already there)` : '', '|', f)
  const total = Object.values(byForm).reduce((n, t) => n + t.add, 0)
  console.log(`${write ? 'imported' : 'would import'} ${total} into ${Object.keys(byForm).length} forms`)
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
