/**
 * Decodes HTML entities ("&amp;", "&#038;") left in post titles and SEO titles/descriptions by
 * earlier imports. Dry run by default; --write saves. Touches only those text fields.
 *
 *   npx tsx scripts/wp-import/fix-title-entities.ts           list what would change
 *   npx tsx scripts/wp-import/fix-title-entities.ts --write   save the changes
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

import { decode } from './entities'

const WRITE = process.argv.includes('--write')
const HAS = /&(#x[0-9a-f]+|#\d+|[a-z]+);/i

type Meta = { title?: string | null; description?: string | null; og?: { title?: string | null; description?: string | null } | null }

async function main() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'posts', pagination: false, depth: 0, draft: true, overrideAccess: true,
    select: { title: true, meta: true, _status: true },
  })
  let changed = 0
  for (const doc of docs as unknown as { id: number; title: string; _status?: string; meta?: Meta }[]) {
    const m = doc.meta ?? {}
    const fields = [doc.title, m.title, m.description, m.og?.title, m.og?.description]
    if (!fields.some((f) => typeof f === 'string' && HAS.test(f))) continue
    const title = decode(doc.title)
    const meta: Meta = {
      title: m.title ? decode(m.title) : m.title,
      description: m.description ? decode(m.description) : m.description,
      og: m.og ? { ...m.og, title: m.og.title ? decode(m.og.title) : m.og.title, description: m.og.description ? decode(m.og.description) : m.og.description } : m.og,
    }
    changed++
    console.log(`#${doc.id} ${doc.title !== title ? `"${doc.title}" -> "${title}"` : '(SEO fields only)'}`)
    if (!WRITE) continue
    await payload.update({
      collection: 'posts', id: doc.id, overrideAccess: true, draft: doc._status === 'draft',
      data: { title, meta: { ...m, ...meta } } as never,
    })
  }
  console.log(`${changed} post(s) ${WRITE ? 'fixed' : 'would change (dry run, nothing saved)'}`)
  process.exit(0)
}

main().catch((e) => { console.error(e); process.exit(1) })
