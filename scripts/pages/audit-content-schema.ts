/**
 * Read-only audit: JSON-LD schema written inside page content (Elementor HTML blocks, Lexical HTML)
 * and in the pages' Schema code boxes, listing addresses that are not full URLs ("/#austin-office"
 * instead of "https://kanerika.com/#austin-office"). Search engines need full URLs in schema.
 *
 *   npx tsx scripts/pages/audit-content-schema.ts
 * Report: wp-exports/import-log/content-schema-audit.json
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const COLLECTIONS = ['pages', 'posts', 'case-studies', 'webinars', 'checklists', 'data-sheets', 'pillar-pages', 'containers', 'popups', 'reuse-templates'] as const
const URL_KEYS = new Set(['@id', 'url', 'item', 'logo', 'image', 'contentUrl', 'thumbnailUrl', 'sameAs', 'hasMap', 'mainEntityOfPage', 'target', 'urlTemplate', 'embedUrl'])

/** Every string inside the document (block fields, rich text…). */
function* strings(v: unknown): Generator<string> {
  if (typeof v === 'string') yield v
  else if (Array.isArray(v)) for (const x of v) yield* strings(x)
  else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* strings(x)
}

/** [key, value] of address-like values that start with "/" (not "//"). */
const relative = (j: unknown, out: string[] = [], key = ''): string[] => {
  if (typeof j === 'string') {
    if (URL_KEYS.has(key) && j.startsWith('/') && !j.startsWith('//')) out.push(`${key}: ${j}`)
  } else if (Array.isArray(j)) j.forEach((x) => relative(x, out, key))
  else if (j && typeof j === 'object') for (const [k, x] of Object.entries(j)) relative(x, out, k)
  return out
}

const typesOf = (j: unknown): string[] => {
  if (!j || typeof j !== 'object') return []
  if (Array.isArray(j)) return j.flatMap(typesOf)
  const o = j as Record<string, unknown>
  const t = o['@type']
  return [...(typeof t === 'string' ? [t] : []), ...(Array.isArray(o['@graph']) ? typesOf(o['@graph']) : [])]
}

const payload = await getPayload({ config })
console.log(`Database: ${(process.env.DATABASE_URL || process.env.DATABASE_URI || '').replace(/^.*@/, '').replace(/[/:].*/, '')} (read only)`)

type Hit = { collection: string; id: number; where: string; source: 'content' | 'schema box'; types: string[]; relative: string[]; invalid?: boolean }
const hits: Hit[] = []
for (const c of COLLECTIONS) {
  for (let page = 1; ; page++) {
    const r = await payload.find({ collection: c as never, limit: 50, page, depth: 0, draft: true, overrideAccess: true })
    for (const d of r.docs as Record<string, unknown>[]) {
      const where = String(d.path ?? d.slug ?? d.title ?? d.id)
      const box = (d.meta as { customSchema?: string } | undefined)?.customSchema
      for (const s of strings(d)) {
        if (!s.includes('application/ld+json')) continue
        const source = s === box ? 'schema box' : 'content'
        for (const m of s.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
          try {
            const j = JSON.parse(m[1])
            hits.push({ collection: c, id: Number(d.id), where, source, types: typesOf(j), relative: relative(j) })
          } catch {
            hits.push({ collection: c, id: Number(d.id), where, source, types: [], relative: [], invalid: true })
          }
        }
      }
    }
    if (!r.hasNextPage) break
  }
}

const bad = hits.filter((h) => h.relative.length)
const invalid = hits.filter((h) => h.invalid)
const dir = path.resolve('wp-exports/import-log')
fs.mkdirSync(dir, { recursive: true })
fs.writeFileSync(path.join(dir, 'content-schema-audit.json'), JSON.stringify({ hits, bad, invalid }, null, 2))
const by = (list: Hit[]) => Object.entries(list.reduce<Record<string, number>>((a, h) => ((a[`${h.collection} / ${h.source}`] = (a[`${h.collection} / ${h.source}`] ?? 0) + 1), a), {}))
console.log(`\nSchema blocks found: ${hits.length} in ${new Set(hits.map((h) => `${h.collection}:${h.id}`)).size} documents`, by(hits))
console.log(`With shortened addresses: ${bad.length} blocks in ${new Set(bad.map((h) => `${h.collection}:${h.id}`)).size} documents`, by(bad))
console.log(`Not valid JSON: ${invalid.length}`, invalid.slice(0, 10).map((h) => `${h.collection}:${h.where}`))
for (const h of bad.slice(0, 12)) console.log(`  ${h.collection} ${h.where} [${h.types.slice(0, 3).join(', ')}] ${h.relative.slice(0, 3).join(' | ')}`)
process.exit(0)
