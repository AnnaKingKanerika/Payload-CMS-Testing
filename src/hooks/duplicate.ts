import type { CollectionBeforeChangeHook, FieldHook } from 'payload'

/**
 * WordPress-style "Duplicate": the copy is a new draft of the current user, with no publish date,
 * no WordPress ID, no edit history and no canonical URL of its own (it would point at the original).
 * The slug gets "-copy" (src/hooks/slug.ts).
 */

/** beforeDuplicate: the copy starts without this value. (undefined would keep it, so null.) */
export const clearOnDuplicate: FieldHook = () => null

/** beforeDuplicate on the author field: the person duplicating becomes the author. */
export const authorOnDuplicate: FieldHook = ({ req, value }) => {
  const user = req.user as { id?: number | string; collection?: string } | null
  return user?.id != null && user.collection === 'users' ? user.id : value
}

const FLAG = 'kcDuplicating'

/**
 * beforeDuplicate (on the WordPress ID field): clears the ID and marks the request, so the
 * collection's beforeChange (finishDuplicate) knows the new document is a copy.
 */
export const markDuplicate: FieldHook = ({ collection, req }) => {
  if (collection?.slug) req.context[FLAG] = collection.slug
  return null
}

/** The copy is a draft (as in WordPress) and has no canonical URL of the original. */
export const finishDuplicate: CollectionBeforeChangeHook = ({ collection, context, data, operation }) => {
  if (operation !== 'create' || context[FLAG] !== collection.slug || !data) return data
  delete context[FLAG]
  data._status = 'draft'
  const meta = data.meta as Record<string, unknown> | undefined
  if (meta && typeof meta === 'object' && 'canonical' in meta) data.meta = { ...meta, canonical: null }
  return data
}
