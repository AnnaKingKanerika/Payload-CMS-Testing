import type { CollectionSlug, Payload } from 'payload'

/**
 * Removes empty drafts left by autosave: Payload creates the record as soon as the "Add New" screen
 * opens, so closing that screen without typing leaves a "(no title)" draft (WordPress cleans up its
 * auto-drafts the same way). Removed only when ALL of these hold:
 *   - no title, and no content (the Content editor, which also holds the Elementor layout blocks),
 *   - no Page Sections (sections), no Elementor layout styling (elementor.css / bodyClasses / wpId),
 *   - no featured image, no excerpt, and an empty SEO box (meta title, description, image),
 *   - never published, and older than an hour (so a draft someone is still writing is never touched).
 * Runs at most every 10 minutes per collection, when its list screen opens.
 * (Replaces src/lib/admin/emptyDrafts.ts, which only looked at the title and content.)
 */

const MIN_AGE_MS = 60 * 60 * 1000
const EVERY_MS = 10 * 60 * 1000
const lastRun = new Map<string, number>()

/** True when a rich text value has no text, image or block in it. */
const isEmptyRichText = (content: unknown): boolean => {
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

const isBlank = (v: unknown): boolean => {
  if (v === null || v === undefined) return true
  if (typeof v === 'string') return !v.trim()
  if (Array.isArray(v)) return v.length === 0
  return false
}

/** Every listed key of a group is blank (a missing group counts as blank). */
const isBlankGroup = (group: unknown, keys: string[]): boolean => {
  if (!group || typeof group !== 'object') return true
  const g = group as Record<string, unknown>
  return keys.every((k) => isBlank(g[k]))
}

type DraftDoc = Record<string, unknown> & { id: number | string }

export const isEmptyDraft = (d: DraftDoc): boolean =>
  isBlank(d.title) &&
  isEmptyRichText(d.content) &&
  isBlank(d.sections) &&
  isBlankGroup(d.elementor, ['css', 'bodyClasses', 'wpId']) &&
  isBlank(d.featuredImage) &&
  isBlank(d.excerpt) &&
  isBlankGroup(d.meta, ['title', 'description', 'image'])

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
    const empty = (docs as unknown as DraftDoc[]).filter(isEmptyDraft)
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
