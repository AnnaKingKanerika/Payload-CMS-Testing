import type { CollectionSlug, Payload } from 'payload'

/**
 * Removes empty drafts left by autosave: Payload creates the record as soon as the "Add New" screen
 * opens, so closing that screen without typing leaves a "(no title)" draft (WordPress cleans up its
 * auto-drafts the same way). Removed only when ALL of these hold: no title, no content, never
 * published, and older than an hour (so a draft someone is still writing is never touched).
 * Runs at most every 10 minutes per collection, when its list screen opens.
 */

const MIN_AGE_MS = 60 * 60 * 1000
const EVERY_MS = 10 * 60 * 1000
const lastRun = new Map<string, number>()

/** True when a rich text value has no text, image or block in it. */
const isEmptyContent = (content: unknown): boolean => {
  if (!content || typeof content !== 'object') return true
  const walk = (n: unknown): boolean => {
    if (!n || typeof n !== 'object') return true
    const node = n as { type?: string; text?: string; children?: unknown[] }
    if (typeof node.text === 'string' && node.text.trim()) return false
    if (node.type && !['root', 'paragraph', 'text', 'linebreak'].includes(node.type)) return false // image, block, list…
    return (node.children ?? []).every(walk)
  }
  return walk((content as { root?: unknown }).root)
}

export async function cleanEmptyDrafts(payload: Payload, collection: string): Promise<number> {
  const now = Date.now()
  if (now - (lastRun.get(collection) ?? 0) < EVERY_MS) return 0
  lastRun.set(collection, now)
  try {
    const { docs } = await payload.find({
      collection: collection as CollectionSlug,
      where: {
        and: [
          { _status: { equals: 'draft' } },
          { or: [{ title: { exists: false } }, { title: { equals: '' } }] },
          { createdAt: { less_than: new Date(now - MIN_AGE_MS).toISOString() } },
        ],
      },
      depth: 0,
      limit: 100,
      pagination: false,
      overrideAccess: true,
    })
    const empty = (docs as unknown as { id: number | string; content?: unknown; title?: string | null }[]).filter(
      (d) => !d.title?.trim() && isEmptyContent(d.content),
    )
    if (!empty.length) return 0
    // Never published (a published version means real content once existed).
    const published = await payload.findVersions({
      collection: collection as CollectionSlug,
      where: { and: [{ parent: { in: empty.map((d) => d.id) } }, { 'version._status': { equals: 'published' } }] },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
    })
    const keep = new Set(published.docs.map((v) => String(typeof v.parent === 'object' ? (v.parent as { id: number | string }).id : v.parent)))
    const ids = empty.map((d) => d.id).filter((id) => !keep.has(String(id)))
    if (!ids.length) return 0
    await payload.delete({ collection: collection as CollectionSlug, where: { id: { in: ids } }, overrideAccess: true })
    payload.logger.info({ msg: `Removed ${ids.length} empty autosave draft(s) from ${collection}` })
    return ids.length
  } catch (e) {
    payload.logger.warn({ msg: 'Empty draft cleanup failed', err: e instanceof Error ? e.message : String(e) })
    return 0
  }
}
