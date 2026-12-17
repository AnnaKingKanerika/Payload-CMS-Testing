import type { CollectionBeforeChangeHook, Field, FilterOptions } from 'payload'

import { postCategoryId, type TermInfo } from '../site/routes'

/** Id of a relationship value, populated or not. */
const relId = (v: unknown): number | null => {
  const id = v && typeof v === 'object' ? (v as { id?: unknown }).id : v
  const n = Number(id)
  return id !== null && id !== undefined && id !== '' && Number.isFinite(n) ? n : null
}

const idsOf = (v: unknown): number[] => (Array.isArray(v) ? v.map(relId).filter((n): n is number => n !== null) : [])

/** Only the categories ticked in this document (none ticked: nothing to pick). */
const onlyChosen: FilterOptions = ({ data }) => {
  const ids = idsOf((data as { categories?: unknown } | undefined)?.categories)
  return ids.length ? { id: { in: ids } } : { id: { exists: false } }
}

/**
 * Yoast's "Primary category": the category used for the post's URL (%category%), breadcrumbs and
 * category label. Empty: filled on save with the category the URL already uses.
 */
export const primaryCategoryField: Field = {
  name: 'primaryCategory',
  label: 'Primary Category',
  type: 'relationship',
  relationTo: 'categories',
  filterOptions: onlyChosen,
  admin: {
    position: 'sidebar',
    condition: (data) => idsOf(data?.categories).length > 0,
    description:
      'Used in the address (/{category}/{slug}/), breadcrumbs and category label. Changing it changes the address: you are offered a redirect.',
  },
}

/**
 * Keeps the primary category one of the ticked categories. When it is empty (or was unticked), it
 * becomes the category the URL uses today (lowest WordPress ID), so saving never moves a post.
 */
export const setPrimaryCategory: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  if (!data) return data
  const ids = idsOf(data.categories !== undefined ? data.categories : originalDoc?.categories)
  const current = relId(data.primaryCategory !== undefined ? data.primaryCategory : originalDoc?.primaryCategory)
  if (!ids.length) {
    data.primaryCategory = null
    return data
  }
  if (current !== null && ids.includes(current)) {
    data.primaryCategory = current
    return data
  }
  const { docs } = await req.payload.find({
    collection: 'categories',
    where: { id: { in: ids } },
    depth: 0,
    limit: 0,
    pagination: false,
    select: { wpId: true },
    overrideAccess: true,
    req,
  })
  const categories = new Map<number, TermInfo>(
    docs.map((c) => [Number(c.id), { id: Number(c.id), slug: '', name: '', parent: null, wpId: (c as { wpId?: number | null }).wpId }]),
  )
  data.primaryCategory = postCategoryId({ categories: ids }, { categories } as never) ?? ids[0]
  return data
}
