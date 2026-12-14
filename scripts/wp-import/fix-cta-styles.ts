/**
 * CTA cards: the "style" field (added 4 Dec) defaults to "service", so cards imported before it
 * existed, or imported without a style, show as purple "Kanerika Service" whatever their colour.
 * This sets each such card's style from its colour (blue -> Case Study, brown -> Checklist, ...).
 * A colour with no style of its own (red, orange) becomes "custom", which shows the colour and icon.
 * Only cards whose style is empty or "service" on a non-purple colour are changed: a style anyone
 * picked on purpose is never "service" on another colour, so those are left alone.
 *
 *   npx tsx scripts/wp-import/fix-cta-styles.ts            dry run: counts per collection
 *   npx tsx scripts/wp-import/fix-cta-styles.ts --write    save the changed documents
 *
 * A published document with a newer unpublished draft is reported, not changed.
 * Report: wp-exports/import-log/fix-cta-styles-<dry|write>.json.
 */
import 'dotenv/config'
import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type CollectionSlug } from 'payload'

import { CTA_STYLES } from '../../src/blocks/cta/CTACard'

const WRITE = process.argv.includes('--write')
const COLLECTIONS = ['posts', 'pages', 'case-studies', 'checklists', 'data-sheets', 'pillar-pages', 'webinars', 'reuse-templates', 'containers'] as CollectionSlug[]
const BY_COLOR = new Map<string, string>(CTA_STYLES.filter((s) => s.color).map((s) => [s.color, s.value]))

if (!(process.env.DATABASE_URL ?? '').includes('ep-lingering') && !(process.env.DATABASE_URL ?? '').includes('localhost')) {
  console.error('Unknown database: refusing to run.')
  process.exit(1)
}

/** Sets the style of every CTA card in a value that needs it; returns how many changed. */
function fix(v: unknown, tally: Record<string, number>): number {
  if (!v || typeof v !== 'object') return 0
  if (Array.isArray(v)) return v.reduce((n: number, x) => n + fix(x, tally), 0)
  const o = v as Record<string, unknown>
  let n = 0
  if (o.blockType === 'cta') {
    const color = String(o.color || 'purple')
    const style = o.style ? String(o.style) : ''
    if ((!style || style === 'service') && color !== 'purple') {
      o.style = BY_COLOR.get(color) ?? 'custom'
      tally[`${color} -> ${o.style}`] = (tally[`${color} -> ${o.style}`] ?? 0) + 1
      n++
    }
  }
  for (const [k, x] of Object.entries(o)) if (k !== 'blockType') n += fix(x, tally)
  return n
}

// The database can drop a connection while it waits (Neon): the query using it fails and is retried,
// instead of the whole run stopping.
process.on('uncaughtException', (e) => {
  if (/terminated|ECONNRESET/i.test(String(e?.message))) return void console.log('  (a database connection dropped; continuing)')
  console.error(e)
  process.exit(1)
})
const payload = await getPayload({ config })
/** A dropped connection (flaky network, database waking up) is retried a few times. */
async function retry<T>(f: () => Promise<T>, tries = 4): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await f()
    } catch (e) {
      if (i >= tries || !/terminated|ECONNRESET|timeout|ETIMEDOUT|fetch failed/i.test(String((e as Error)?.message) + String((e as { cause?: Error })?.cause?.message))) throw e
      console.log(`  connection dropped, retrying (${i})…`)
      await new Promise((r) => setTimeout(r, 3000 * i))
    }
  }
}
const report: Record<string, { docs: number; changedDocs: number; cards: number; tally: Record<string, number>; skipped: { id: number; why: string }[]; ids: number[] }> = {}
for (const collection of COLLECTIONS) {
  const r = (report[collection] = { docs: 0, changedDocs: 0, cards: 0, tally: {}, skipped: [] as { id: number; why: string }[], ids: [] as number[] })
  const versioned = !!payload.collections[collection].config.versions?.drafts
  for (let page = 1; ; page++) {
    const res = await retry(() => payload.find({ collection, draft: true, depth: 0, limit: 50, page, overrideAccess: true, sort: 'id' }))
    for (const doc of res.docs as unknown as Record<string, unknown>[]) {
      r.docs++
      const copy = structuredClone(doc)
      const n = fix(copy, r.tally)
      if (!n) continue
      r.changedDocs++
      r.ids.push(doc.id as number)
      r.cards += n
      if (!WRITE) continue
      try {
        let draft = false
        if (versioned) {
          const main = (await retry(() => payload.findByID({ collection, id: doc.id as number, draft: false, depth: 0, overrideAccess: true }))) as unknown as Record<string, unknown>
          if (main._status === 'published' && doc._status !== 'published') {
            r.skipped.push({ id: doc.id as number, why: 'published, with a newer unpublished draft' })
            continue
          }
          draft = doc._status !== 'published'
        }
        // Only the top-level fields that hold a changed card are sent.
        const data = Object.fromEntries(Object.keys(copy).filter((k) => JSON.stringify(copy[k]) !== JSON.stringify(doc[k])).map((k) => [k, copy[k]]))
        await retry(() => payload.update({ collection, id: doc.id as number, data: data as never, draft, overrideAccess: true, context: { disableRevalidate: true } }))
      } catch (e) {
        r.skipped.push({ id: doc.id as number, why: `ERROR ${(e as Error).message.slice(0, 200)}` })
      }
    }
    if (WRITE && r.changedDocs) console.log(`  ${collection}: ${r.docs}/${res.totalDocs} read, ${r.changedDocs} fixed so far`)
    if (page >= res.totalPages) break
  }
  console.log(`${collection}: ${r.docs} documents, ${r.changedDocs} with cards to fix (${r.cards} cards)${r.skipped.length ? `, ${r.skipped.length} skipped` : ''}`)
}
const out = path.resolve(`wp-exports/import-log/fix-cta-styles-${WRITE ? 'write' : 'dry'}.json`)
fs.writeFileSync(out, JSON.stringify(report, null, 1))
console.log(`Report: ${out}`)
process.exit(0)
