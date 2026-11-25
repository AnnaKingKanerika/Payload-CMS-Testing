/**
 * Copies WordPress taxonomy terms (other than categories, see import-categories.ts) into the CMS
 * from the snapshot in wp-exports/cache (no request to WordPress): name, slug, description,
 * parent and WordPress ID, so term URLs stay the same.
 *
 *   npx tsx scripts/wp-import/import-terms.ts webinar-status           (add --dry to only print)
 *   npx tsx scripts/wp-import/import-terms.ts tags domains_tag industries_tag services_tag
 *
 * Names are WordPress's taxonomy names (map.ts TAXONOMIES). Running it again updates the terms,
 * matched by WordPress ID and then by slug, instead of duplicating them.
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { TAXONOMIES } from './map'

type WpTerm = { id: number; name: string; slug: string; parent?: number; count: number; description?: string }

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

async function main() {
  const dry = process.argv.includes('--dry')
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const chosen = TAXONOMIES.filter((t) => t.wp !== 'categories' && names.includes(t.wp))
  if (!chosen.length) throw new Error(`Pass one or more of: ${TAXONOMIES.filter((t) => t.wp !== 'categories').map((t) => t.wp).join(', ')}`)

  const payload = dry ? null : await getPayload({ config })
  for (const tax of chosen) {
    const terms = (JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache', `tax-${tax.wp}.json`), 'utf8')) as WpTerm[]).sort(
      (a, b) => Number(Boolean(a.parent)) - Number(Boolean(b.parent)) || a.id - b.id,
    )
    console.log(`\n${tax.label} (${tax.cms}): ${terms.length} terms`)
    for (const t of terms) console.log(`  ${String(t.id).padStart(5)}  ${decode(t.name).padEnd(30)} /${t.slug}/  (${t.count})`)
    if (!payload) continue

    const hasParent = Boolean((payload.collections as Record<string, { config: { fields: { name?: string }[] } }>)[tax.cms]?.config.fields.some((f) => f.name === "parent"))
    const ids = new Map<number, number>()
    let created = 0
    let updated = 0
    for (const t of terms) {
      const { docs } = await payload.find({
        collection: tax.cms as never,
        where: { or: [{ wpId: { equals: t.id } }, { slug: { equals: t.slug } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const data: Record<string, unknown> = { name: decode(t.name), slug: t.slug, description: decode(t.description ?? '') || null, wpId: t.id }
      if (hasParent) data.parent = t.parent ? (ids.get(t.parent) ?? null) : null
      const doc = docs[0]
        ? await payload.update({ collection: tax.cms as never, id: (docs[0] as { id: number }).id, data: data as never, overrideAccess: true })
        : await payload.create({ collection: tax.cms as never, data: data as never, overrideAccess: true })
      if (docs[0]) updated++
      else created++
      ids.set(t.id, (doc as { id: number }).id)
    }
    console.log(`  Done: ${created} added, ${updated} updated.`)
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
