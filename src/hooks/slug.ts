import type { CollectionSlug, Field, FieldHook, PayloadRequest, Where } from 'payload'

import { toSlug } from '../lib/slug'

type RowLike = { fields: Field[] }

type SlugRules = {
  /** Field the slug is generated from (title, name). */
  useAsSlug: string
  /** 'parent': unique among pages with the same parent (Pages, whose full path is unique). */
  scope?: 'collection' | 'parent'
  /**
   * false: the slug is generated from the title on create only, then stays fixed (collections
   * without autosave regenerate it on every save otherwise, which changes URLs and template keys).
   */
  generateOnUpdate?: boolean
}

const relId = (v: unknown): number | string | null => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return ((v as { id?: number | string; value?: number | string }).id ?? (v as { value?: number | string }).value) ?? null
  return v as number | string
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * The first free slug of the "candidate", "candidate-2", "candidate-3"... family, as WordPress
 * does. Trashed documents count (they still hold their slug and can be restored).
 */
export async function freeSlug(args: {
  req: PayloadRequest
  collection: string
  candidate: string
  id?: number | string | null
  parent?: number | string | null
  scope?: 'collection' | 'parent'
  trash?: boolean
}): Promise<string> {
  const { req, collection, candidate, id, parent, scope = 'collection', trash } = args
  const and: Where[] = [{ or: [{ slug: { equals: candidate } }, { slug: { like: `${candidate}-` } }] }]
  if (id !== undefined && id !== null) and.push({ id: { not_equals: id } })
  if (scope === 'parent') and.push(parent ? { parent: { equals: parent } } : { parent: { exists: false } })
  const { docs } = await req.payload.find({
    collection: collection as CollectionSlug,
    where: { and },
    depth: 0,
    limit: 1000,
    pagination: false,
    overrideAccess: true,
    select: { slug: true } as never,
    ...(trash ? { trash: true } : {}),
    req,
  })
  const family = new RegExp(`^${escapeRe(candidate)}(?:-(\\d+))?$`)
  const taken = new Set((docs as { slug?: string | null }[]).map((d) => d.slug).filter((s): s is string => typeof s === 'string' && family.test(s)))
  if (!taken.has(candidate)) return candidate
  let n = 2
  while (taken.has(`${candidate}-${n}`)) n++
  return `${candidate}-${n}`
}

/**
 * WordPress-style unique slugs: instead of a "Value must be unique" error, a slug that is already
 * used gets -2, -3... Runs only when the slug is being set: on create, when the editor changes it,
 * or when it is about to be generated again from a changed title. Otherwise the stored slug is kept.
 */
const uniqueSlugHook =
  ({ useAsSlug, scope = 'collection', generateOnUpdate = true }: SlugRules): FieldHook =>
  async ({ value, siblingData, originalDoc, operation, collection, req }) => {
    if (!collection || (operation !== 'create' && operation !== 'update')) return value
    const original = typeof originalDoc?.slug === 'string' ? originalDoc.slug : undefined
    const typed = typeof value === 'string' ? value.trim() : ''
    let candidate = ''
    if (operation === 'create') {
      const source = typed || (typeof siblingData?.[useAsSlug] === 'string' ? (siblingData[useAsSlug] as string) : '')
      candidate = source ? toSlug(source) : ''
    } else if (typed && typed !== original) {
      candidate = typed
    } else if (generateOnUpdate && (siblingData?.generateSlug ?? originalDoc?.generateSlug) === true) {
      // Payload's slug field will regenerate the slug from the title on this save.
      const title = siblingData?.[useAsSlug] ?? originalDoc?.[useAsSlug]
      const predicted = typeof title === 'string' && title ? toSlug(title) : ''
      if (predicted && predicted !== original) candidate = predicted
    }
    if (!candidate) return value
    const parentRef = siblingData?.parent !== undefined ? siblingData.parent : originalDoc?.parent
    try {
      const free = await freeSlug({
        req,
        collection: collection.slug,
        candidate,
        id: originalDoc?.id as number | string | undefined,
        parent: relId(parentRef),
        scope,
        trash: Boolean(collection.trash),
      })
      return free === candidate ? value : free
    } catch (err) {
      req.payload.logger.warn({ err, msg: `Could not check the slug "${candidate}" for duplicates` })
      return value
    }
  }

/** Duplicate: "my-page" becomes "my-page-copy" (then -copy-2... by the unique-slug hook). */
const slugOnDuplicate: FieldHook = ({ value }) =>
  typeof value === 'string' && value ? `${value.replace(/-copy(?:-\d+)?$/, '')}-copy` : value

/**
 * Adds the slug rules to the row built by Payload's slugField(): unique WordPress-style slugs,
 * "-copy" on duplicate and, when asked, generation on create only. No database change.
 */
export function withSlugRules<R extends RowLike>(row: R, rules: SlugRules): R {
  for (const f of row.fields) {
    if (!('name' in f)) continue
    if (f.name === 'slug' && f.type === 'text') {
      f.hooks = {
        ...f.hooks,
        beforeValidate: [...(f.hooks?.beforeValidate ?? []), uniqueSlugHook(rules)],
        beforeDuplicate: [slugOnDuplicate],
      }
    }
    if (f.name === 'generateSlug' && f.type === 'checkbox' && rules.generateOnUpdate === false) {
      const original = f.hooks?.beforeChange ?? []
      f.hooks = {
        ...f.hooks,
        // On update the slug stays as stored (or as the editor typed it); the box goes off.
        beforeChange: original.map((hook): FieldHook => (args) => (args.operation === 'create' ? hook(args) : false)),
      }
    }
  }
  return row
}
