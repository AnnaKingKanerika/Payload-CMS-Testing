import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
const payload = await getPayload({ config })
console.log('DB host:', (process.env.DATABASE_URL || '').replace(/^.*@/, '').replace(/\/.*/, ''))
const rows: string[] = []
for (const slug of Object.keys(payload.collections)) {
  if (slug.startsWith('payload-')) continue
  const t = Date.now()
  try {
    const all = await payload.count({ collection: slug as never, overrideAccess: true })
    const hasDrafts = !!(payload.collections as any)[slug].config.versions?.drafts
    const pub = hasDrafts ? (await payload.count({ collection: slug as never, where: { _status: { equals: 'published' } } as never, overrideAccess: true })).totalDocs : '-'
    // deep read of the latest 25 (exercises afterRead hooks + relationships)
    const deep = await payload.find({ collection: slug as never, limit: 25, depth: 2, draft: hasDrafts, sort: '-updatedAt', overrideAccess: true })
    rows.push(`OK   ${slug.padEnd(22)} total=${String(all.totalDocs).padEnd(6)} published=${String(pub).padEnd(6)} deep-read=${deep.docs.length} (${Date.now() - t}ms)`)
  } catch (e: any) { rows.push(`FAIL ${slug.padEnd(22)} ${e.message}`) }
}
for (const g of (config as any).globals ?? (await config).globals) {
  try { await payload.findGlobal({ slug: g.slug, overrideAccess: true }); rows.push(`OK   global:${g.slug}`) } catch (e: any) { rows.push(`FAIL global:${g.slug} ${e.message}`) }
}
console.log(rows.join('\n'))
process.exit(0)
