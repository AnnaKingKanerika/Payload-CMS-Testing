/**
 * All Forms: gives fields the site created as plain Text their proper type.
 *   phone / mobile / tel  → Phone (phone keypad, checked as a phone number)
 *   date / time           → Select (dropdown; the webinar form fills the choices from each webinar)
 * Label, required, width and placeholder are kept. Submissions are not touched (their answers are
 * stored by Field ID, which stays the same).
 *
 * Dry run by default (lists the changes); --write saves them.
 *   npx tsx scripts/forms/fix-field-types.ts [--write]
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

import { placeholderFor } from '../../src/lib/forms/placeholders'

const WRITE = process.argv.includes('--write')

type Block = { id?: string; blockType: string; name?: string; label?: string; required?: boolean; width?: number; placeholder?: string; defaultValue?: unknown; [k: string]: unknown }

const newType = (f: Block): 'phone' | 'select' | null => {
  if (f.blockType !== 'text' || !f.name) return null
  if (/^(phone|mobile|tel|telephone|phone[_-]?number|mobile[_-]?number)$/i.test(f.name)) return 'phone'
  if (/^(date|time)$/i.test(f.name)) return 'select'
  return null
}

const payload = await getPayload({ config })
console.log(`Database: ${(process.env.DATABASE_URL || process.env.DATABASE_URI || '').replace(/^.*@/, '').replace(/[/:].*/, '')}`)
console.log(WRITE ? 'WRITE: saving changes' : 'DRY RUN: nothing is saved (add --write to save)')

const { docs } = await payload.find({ collection: 'forms', limit: 0, pagination: false, depth: 0, overrideAccess: true })
let forms = 0
let fields = 0
for (const form of docs as unknown as { id: number; title: string; fields?: Block[] }[]) {
  const list = form.fields ?? []
  const changes: string[] = []
  const next = list.map((f) => {
    const to = newType(f)
    if (!to) return f
    changes.push(`${f.name} (${f.label ?? ''}): Text → ${to === 'phone' ? 'Phone' : 'Select'}`)
    // A new row in the new type's table (no id), with the same settings.
    const base = { blockType: to, name: f.name, label: f.label, required: f.required, width: f.width }
    return to === 'phone'
      ? { ...base, defaultValue: f.defaultValue, placeholder: f.placeholder || placeholderFor({ name: f.name, label: f.label, blockType: 'phone' }) }
      : { ...base, options: [], placeholder: f.placeholder || placeholderFor({ name: f.name, label: f.label, blockType: 'select' }) }
  })
  if (!changes.length) continue
  forms++
  fields += changes.length
  console.log(`\n#${form.id} ${form.title}`)
  for (const c of changes) console.log(`   ${c}`)
  if (WRITE) await payload.update({ collection: 'forms', id: form.id, data: { fields: next } as never, overrideAccess: true, context: { skipNotify: true } })
}
console.log(`\n${fields} fields in ${forms} forms ${WRITE ? 'changed' : 'would change'}.`)
process.exit(0)
