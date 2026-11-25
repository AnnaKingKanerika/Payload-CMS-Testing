import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  Condition,
  Payload,
} from 'payload'

/**
 * ACF "location rules": a field group shows only for posts in certain categories, or only for
 * pages under a certain parent page, as in WordPress.
 *
 * Payload checks field conditions on the server while building the form (also each time a field
 * changes), and a condition must answer synchronously. So category slugs and page paths are
 * kept in memory: loaded once at startup (onInit in payload.config.ts) and updated by the hooks
 * below whenever a category or page is saved or deleted.
 */

// One store for the whole server process. Next.js loads this file more than once (the admin
// pages and the API are bundled separately), so plain module variables would leave the admin
// with an empty list and every category-based box hidden.
type Store = {
  categorySlugs: Map<string, string>
  pagePaths: Map<string, string>
  /** Webinar Status terms: id -> slug. */
  statusSlugs: Map<string, string>
  payload?: Payload
  loading?: Promise<void>
}
const g = globalThis as typeof globalThis & { __kcLocationRules?: Store }
const store: Store = (g.__kcLocationRules ??= { categorySlugs: new Map(), pagePaths: new Map(), statusSlugs: new Map() })
// A store made before statusSlugs existed (dev server hot reload).
store.statusSlugs ??= new Map()
const { categorySlugs, pagePaths, statusSlugs } = store

/** A category or page the list does not know yet (made by another process, e.g. an import): reload it. */
const refresh = () => {
  if (store.loading) return
  store.loading = (async () => {
    // Loaded here, not at the top: the config itself imports this file.
    const payload = store.payload ?? (await (await import('payload')).getPayload({ config: (await import('@payload-config')).default }))
    await primeLocationRules(payload)
  })()
    .catch(() => undefined)
    .finally(() => {
      store.loading = undefined
    })
}

export async function primeLocationRules(payload: Payload) {
  store.payload = payload
  const [categories, pages, statuses] = await Promise.all([
    payload.find({
      collection: 'categories',
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { slug: true },
    }),
    payload.find({
      collection: 'pages',
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      draft: true,
      select: { path: true },
    }),
    payload.find({
      collection: 'webinar-statuses',
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { slug: true },
    }),
  ])
  categorySlugs.clear()
  for (const c of categories.docs) categorySlugs.set(String(c.id), String(c.slug))
  pagePaths.clear()
  for (const p of pages.docs) if (p.path) pagePaths.set(String(p.id), String(p.path))
  statusSlugs.clear()
  for (const t of statuses.docs) statusSlugs.set(String(t.id), String(t.slug))
}

export const rememberStatus: CollectionAfterChangeHook = ({ doc }) => {
  if (doc?.id && doc.slug) statusSlugs.set(String(doc.id), String(doc.slug))
  return doc
}

export const forgetStatus: CollectionAfterDeleteHook = ({ id }) => {
  statusSlugs.delete(String(id))
}

export const rememberCategory: CollectionAfterChangeHook = ({ doc }) => {
  if (doc?.id && doc.slug) categorySlugs.set(String(doc.id), String(doc.slug))
  return doc
}

export const forgetCategory: CollectionAfterDeleteHook = ({ id }) => {
  categorySlugs.delete(String(id))
}

export const rememberPage: CollectionAfterChangeHook = ({ doc }) => {
  if (doc?.id && doc.path) pagePaths.set(String(doc.id), String(doc.path))
  return doc
}

export const forgetPage: CollectionAfterDeleteHook = ({ id }) => {
  pagePaths.delete(String(id))
}

/** Relationship value(s) from form data -> ids as strings. */
const ids = (value: unknown): string[] =>
  (Array.isArray(value) ? value : value == null ? [] : [value])
    .map((v) => (v && typeof v === 'object' ? ((v as { id?: unknown; value?: unknown }).id ?? (v as { value?: unknown }).value) : v))
    .filter((v) => v !== null && v !== undefined && v !== '')
    .map(String)

/** ACF: post_category == category:{slug}. Matches the post's categories. */
export const inCategory =
  (...slugs: string[]): Condition =>
  (data) => {
    const chosen = ids(data?.categories)
    if (chosen.some((id) => !categorySlugs.has(id))) refresh()
    return chosen.some((id) => slugs.includes(categorySlugs.get(id) ?? ''))
  }

/** Webinars: show when one of these Webinar Status terms (by slug) is ticked, e.g. 'microsoft'. */
export const hasWebinarStatus =
  (...slugs: string[]): Condition =>
  (data) => {
    const chosen = ids(data?.webinarStatus)
    if (chosen.some((id) => !statusSlugs.has(id))) refresh()
    return chosen.some((id) => slugs.includes(statusSlugs.get(id) ?? ''))
  }

/** ACF: page_parent == {page}. The page's direct parent has one of these URL paths (e.g. "/services/"). */
export const childOf =
  (...parentPaths: string[]): Condition =>
  (data) => {
    const parent = ids(data?.parent)[0]
    if (parent && !pagePaths.has(parent)) refresh()
    return Boolean(parent && parentPaths.includes(pagePaths.get(parent) ?? ''))
  }

/** ACF conditional logic: show when a sibling checkbox is ticked. */
export const whenChecked =
  (field: string): Condition =>
  (_, siblingData) =>
    Boolean(siblingData?.[field])

/** ACF conditional logic: show when a sibling field has a value ("!= empty"). */
export const whenFilled =
  (field: string): Condition =>
  (_, siblingData) => {
    const v = siblingData?.[field]
    return v !== null && v !== undefined && v !== ''
  }
