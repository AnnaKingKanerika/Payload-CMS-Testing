/**
 * Fills in the Form topic (Pages → Form topic) of every money page that has none, from its title
 * (src/lib/forms/formTopic.ts), and gives every form's message box (All Forms → a Textarea field
 * whose Field ID is message / query / comments…) the default value
 * "I need help with {{form_topic}} solutions." where it has none.
 *
 * Pages: only the Form topic column is written (the page and its latest version), so no new
 * version, no change to "last modified", and drafts stay drafts. Nothing that has a value is changed.
 *
 *   npx tsx scripts/forms/form-topics.ts [--dry]
 */
import 'dotenv/config'

import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { defaultFormTopic } from '../../src/lib/forms/formTopic'

const DRY = process.argv.includes('--dry')
const MESSAGE = 'I need help with {{form_topic}} solutions.'
const MESSAGE_FIELD = /message|quer|comment|help|detail/i

type Row = { id: number; title: string | null; path: string | null; form_topic: string | null }

async function main() {
  const payload = await getPayload({ config })
  const db = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rows: Row[] }> } }).drizzle

  // Pages.
  const { rows } = await db.execute(sql`select id, title, path, form_topic from pages order by path`)
  let pages = 0
  for (const p of rows) {
    if (p.form_topic?.trim()) continue
    const topic = defaultFormTopic(p.title, p.path)
    if (!topic) continue
    pages++
    console.log(`  ${p.path} → ${topic}`)
    if (DRY) continue
    await db.execute(sql`update pages set form_topic = ${topic} where id = ${p.id} and coalesce(form_topic, '') = ''`)
    await db.execute(sql`update _pages_v set version_form_topic = ${topic} where parent_id = ${p.id} and latest = true and coalesce(version_form_topic, '') = ''`)
  }
  console.log(`Pages: ${pages} money pages ${DRY ? 'would get' : 'got'} a form topic.`)

  // Forms.
  const { docs } = await payload.find({ collection: 'forms', limit: 500, depth: 0, pagination: false, overrideAccess: true })
  for (const form of docs as { id: number; title: string; fields?: Record<string, unknown>[] }[]) {
    let changed = false
    const fields = (form.fields ?? []).map((f) => {
      if (f.blockType !== 'textarea' || !MESSAGE_FIELD.test(String(f.name ?? '')) || String(f.defaultValue ?? '').trim()) return f
      changed = true
      return { ...f, defaultValue: MESSAGE }
    })
    if (!changed) continue
    console.log(`Form #${form.id} "${form.title}": message box → "${MESSAGE}"`)
    if (!DRY) await payload.update({ collection: 'forms', id: form.id, data: { fields } as never, overrideAccess: true, depth: 0 })
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('ERR', e instanceof Error ? e.message : e)
    process.exit(1)
  })
