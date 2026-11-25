/**
 * Copies every post category from kanerika.com (WordPress) into the CMS: name, slug, description,
 * parent and WordPress ID, so archive URLs stay the same (/resources/{slug}/).
 *
 *   npm run wp:categories          (add --dry to only print the list)
 *
 * WordPress is only read (GET, see wp.ts). Running it again updates the categories, matched by
 * WordPress ID and then by slug, instead of duplicating them.
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

import { wpGetAll } from './wp'

type WpCategory = { id: number; name: string; slug: string; parent: number; count: number; description: string }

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
  const wp = (await wpGetAll<WpCategory>('categories', { context: 'view' })).sort((a, b) => a.id - b.id)
  console.log(`WordPress categories: ${wp.length}`)
  for (const c of wp) console.log(`  ${String(c.id).padStart(5)}  ${decode(c.name).padEnd(22)} /${c.slug}/  (${c.count} posts)`)
  if (dry) return

  const payload = await getPayload({ config })
  const ids = new Map<number, number>() // WordPress ID -> CMS ID
  // Parents first, so each child can point at its parent.
  const ordered = [...wp].sort((a, b) => Number(a.parent !== 0) - Number(b.parent !== 0))
  let created = 0
  let updated = 0
  for (const c of ordered) {
    const { docs } = await payload.find({
      collection: 'categories',
      where: { or: [{ wpId: { equals: c.id } }, { slug: { equals: c.slug } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const data = {
      name: decode(c.name),
      slug: c.slug,
      description: decode(c.description) || null,
      parent: c.parent ? (ids.get(c.parent) ?? null) : null,
      wpId: c.id,
    }
    const doc = docs[0]
      ? await payload.update({ collection: 'categories', id: docs[0].id, data: data as never, overrideAccess: true })
      : await payload.create({ collection: 'categories', data: data as never, overrideAccess: true })
    if (docs[0]) updated++
    else created++
    ids.set(c.id, doc.id as number)
  }
  console.log(`Done: ${created} added, ${updated} updated.`)
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
