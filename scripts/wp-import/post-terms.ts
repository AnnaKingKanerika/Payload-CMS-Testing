/**
 * A WordPress post's Domains / Industries / Services (domains_tag, industries_tag, services_tag term
 * IDs) as CMS term IDs, matched by the terms' WordPress ID (scripts/wp-import/import-terms.ts).
 */
import type { Payload } from 'payload'

export type WpPostTerms = { domains_tag?: number[]; industries_tag?: number[]; services_tag?: number[] }

const FIELDS = [
  ['domains_tag', 'domains'],
  ['industries_tag', 'industries'],
  ['services_tag', 'services'],
] as const

/** WordPress term ID → CMS term ID, per collection (loaded once). */
const maps = new Map<string, Map<number, number>>()

async function mapFor(payload: Payload, collection: 'domains' | 'industries' | 'services') {
  let m = maps.get(collection)
  if (!m) {
    const { docs } = await payload.find({ collection, limit: 0, pagination: false, depth: 0, overrideAccess: true })
    m = new Map((docs as unknown as { id: number; wpId?: number | null }[]).filter((d) => d.wpId).map((d) => [Number(d.wpId), d.id]))
    maps.set(collection, m)
  }
  return m
}

/** { domains, industries, services } for the CMS, plus the WordPress terms not found in the CMS. */
export async function postTerms(payload: Payload, wp: WpPostTerms) {
  const out: { domains: number[]; industries: number[]; services: number[] } = { domains: [], industries: [], services: [] }
  const missing: string[] = []
  for (const [wpField, collection] of FIELDS) {
    const m = await mapFor(payload, collection)
    for (const wpId of wp[wpField] ?? []) {
      const id = m.get(wpId)
      if (id) out[collection].push(id)
      else missing.push(`${collection} #${wpId}`)
    }
  }
  return { ...out, missing }
}

type WpTag = { id: number; name: string; slug: string; description?: string }
let wpTags: Map<number, WpTag> | null = null

const decode = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&#8217;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

/**
 * A post's WordPress tags as CMS tag IDs. Tags are created only when a post uses them (WordPress
 * has 3,000+ tags, many unused): same name, slug and WordPress ID, from the snapshot
 * (wp-exports/cache/tax-tags.json). Pass dry to only look them up.
 */
export async function postTags(payload: Payload, wpTagIds: number[] | undefined, dry = false) {
  if (!wpTags) {
    const fs = await import('node:fs')
    const list = JSON.parse(fs.readFileSync('wp-exports/cache/tax-tags.json', 'utf8')) as WpTag[]
    wpTags = new Map(list.map((t) => [t.id, t]))
  }
  const out: number[] = []
  const created: string[] = []
  for (const wpId of wpTagIds ?? []) {
    const wp = wpTags.get(wpId)
    if (!wp) continue
    const found = await payload.find({ collection: 'tags', where: { or: [{ wpId: { equals: wpId } }, { slug: { equals: wp.slug } }] }, limit: 1, depth: 0, overrideAccess: true })
    let id = (found.docs[0] as { id: number } | undefined)?.id
    if (!id) {
      created.push(decode(wp.name))
      if (dry) continue
      const doc = await payload.create({ collection: 'tags', data: { name: decode(wp.name), slug: wp.slug, description: decode(wp.description ?? '') || null, wpId } as never, overrideAccess: true })
      id = (doc as { id: number }).id
    }
    out.push(id)
  }
  return { ids: out, created }
}
