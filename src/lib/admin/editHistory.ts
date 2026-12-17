import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionSlug, Field } from 'payload'

/** How far back the "Latest Update" popup looks. */
export const HISTORY_DAYS = 3
/** Revisions older than this are deleted (the newest one and the live one are always kept). */
export const KEEP_REVISIONS_DAYS = 60

/**
 * Who saved this version. Stored as plain values, not a link to the user, so the history still
 * reads correctly after a user is renamed or deleted. Payload copies them into every version.
 */
export const editedByFields: Field[] = [
  // A duplicate starts without the original's editor (recordEditor stamps the person duplicating).
  { name: 'editedBy', type: 'text', admin: { hidden: true }, hooks: { beforeDuplicate: [() => null] } },
  { name: 'editedById', type: 'number', admin: { hidden: true }, hooks: { beforeDuplicate: [() => null] } },
]

/** Stamps the logged-in user on every save: Publish, Save Draft and autosave. */
export const recordEditor: CollectionBeforeChangeHook = ({ data, req }) => {
  const user = req.user as { id?: number | string; name?: string | null } | null
  if (user?.id != null && data) {
    data.editedBy = user.name?.trim() || `User #${user.id}`
    data.editedById = Number(user.id)
  }
  return data
}

// At most one clean-up per document every 10 minutes: autosave runs every few seconds.
const lastPrune = new Map<string, number>()

/**
 * Keeps 60 days of revisions per document. Older ones are deleted, except the newest version
 * (the draft being edited) and the newest published one, which Payload needs to know the
 * document is live. Payload's own maxPerDoc cap still applies on top.
 */
export const pruneOldVersions: CollectionAfterChangeHook = async ({ collection, doc, operation, req }) => {
  if (operation !== 'update') return doc
  const key = `${collection.slug}:${doc.id}`
  const now = Date.now()
  if (now - (lastPrune.get(key) ?? 0) < 10 * 60_000) return doc
  lastPrune.set(key, now)
  try {
    const cutoff = new Date(now - KEEP_REVISIONS_DAYS * 24 * 3600_000).toISOString()
    const slug = collection.slug as CollectionSlug
    const published = await req.payload.findVersions({
      collection: slug,
      where: { and: [{ parent: { equals: doc.id } }, { 'version._status': { equals: 'published' } }] },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      req,
    })
    const keep = published.docs.map((v) => v.id)
    await req.payload.db.deleteVersions({
      collection: slug,
      req,
      where: {
        and: [
          { parent: { equals: doc.id } },
          { updatedAt: { less_than: cutoff } },
          { latest: { not_equals: true } },
          ...(keep.length ? [{ id: { not_in: keep } }] : []),
        ],
      },
    })
  } catch (err) {
    req.payload.logger.warn({ err, msg: `Could not prune old versions of ${key}` })
  }
  return doc
}
