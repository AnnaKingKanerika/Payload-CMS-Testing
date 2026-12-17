/**
 * Public URLs of every content type, built from Settings > Permalinks like WordPress.
 * No Payload runtime imports: used by the config, the preview route and the frontend.
 */

import {
  BASED_COLLECTIONS,
  DEFAULT_PERMALINKS,
  fillStructure,
  type BasedCollection,
  type PermalinkSettings,
} from './permalinks'

export type ContentCollection =
  | 'posts'
  | 'pages'
  | 'case-studies'
  | 'checklists'
  | 'data-sheets'
  | 'pillar-pages'
  | 'webinars'

export const contentCollections: ContentCollection[] = [
  'posts',
  'pages',
  'case-studies',
  'checklists',
  'data-sheets',
  'pillar-pages',
  'webinars',
]

export const isBasedCollection = (c: string): c is BasedCollection =>
  BASED_COLLECTIONS.some((b) => b.collection === c)

/** WordPress's default category, used when a post has none. */
export const DEFAULT_CATEGORY_SLUG = 'uncategorized'

export type TermInfo = {
  id: number
  slug: string
  name: string
  parent: number | null
  /** WordPress term ID: WordPress picks a post's URL category by the lowest one. */
  wpId?: number | null
}

/**
 * Everything needed to turn a document into its URL, loaded once per request
 * (see getLinker in data.ts).
 */
export type Linker = {
  settings: PermalinkSettings
  categories: Map<number, TermInfo>
  /** Author slugs by user id; filled only when the structure uses %author%. */
  authors: Map<number, string>
  /** Site timezone (Settings > General), for %year% %monthnum% %day% ... */
  timezone: string
}

export const emptyLinker = (settings: PermalinkSettings = DEFAULT_PERMALINKS): Linker => ({
  settings,
  categories: new Map(),
  authors: new Map(),
  timezone: 'UTC',
})

type Rel = number | string | { id?: number | string; slug?: string | null; parent?: unknown } | null | undefined

const relId = (value: Rel): number | null => {
  if (value === null || value === undefined) return null
  const id = typeof value === 'object' ? value.id : value
  const n = Number(id)
  return Number.isFinite(n) ? n : null
}

/** "parent/child" for a nested category, like WordPress's %category%. */
export const categoryPath = (linker: Linker, id: number): string => {
  const parts: string[] = []
  const seen = new Set<number>()
  let current = linker.categories.get(id)
  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    parts.unshift(current.slug)
    current = current.parent ? linker.categories.get(current.parent) : undefined
  }
  return parts.join('/')
}

/**
 * The category in a post's URL: its Primary Category when that is one of its categories; else, of
 * its categories, the one with the lowest WordPress ID (WordPress's rule; every live post URL
 * follows it). Categories made in the CMS (no WordPress ID) come after those, by CMS ID. Without the
 * linker, the lowest CMS ID.
 */
export const postCategoryId = (doc: { categories?: Rel[] | null; primaryCategory?: Rel }, linker?: Linker): number | null => {
  const ids = (doc.categories ?? []).map(relId).filter((n): n is number => n !== null)
  if (!ids.length) return null
  const primary = relId(doc.primaryCategory)
  if (primary !== null && ids.includes(primary)) return primary
  const key = (id: number) => {
    const wp = linker?.categories.get(id)?.wpId
    return wp ? [0, wp] : [1, id]
  }
  return ids.reduce((best, id) => {
    const [a, b] = key(id)
    const [c, d] = key(best)
    return a < c || (a === c && b < d) ? id : best
  })
}

const fallbackSlug = (value: Rel): string | undefined =>
  value && typeof value === 'object' && value.slug ? value.slug : undefined

/** %category% of a post. Works with ids or populated categories. */
export const postCategoryPath = (linker: Linker, doc: { categories?: Rel[] | null; primaryCategory?: Rel }): string => {
  const id = postCategoryId(doc, linker)
  if (id && linker.categories.has(id)) return categoryPath(linker, id)
  return doc.categories?.map(fallbackSlug).find(Boolean) ?? DEFAULT_CATEGORY_SLUG
}

const two = (n: number) => String(n).padStart(2, '0')

const dateParts = (value: string | null | undefined, timezone: string) => {
  const date = value ? new Date(value) : new Date()
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(date)
        .map((p) => [p.type, p.value]),
    )
    return { year: parts.year, monthnum: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute, second: parts.second }
  } catch {
    return {
      year: String(date.getUTCFullYear()),
      monthnum: two(date.getUTCMonth() + 1),
      day: two(date.getUTCDate()),
      hour: two(date.getUTCHours()),
      minute: two(date.getUTCMinutes()),
      second: two(date.getUTCSeconds()),
    }
  }
}

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

type DocLike = {
  id?: number | string
  slug?: string | null
  path?: string | null
  publishedAt?: string | null
  createdAt?: string | null
  author?: Rel
  categories?: Rel[] | null
  primaryCategory?: Rel
}

/** Path of the CMS page shown as the home page ("/"). */
export const HOME_PAGE_PATH = '/home/'

/** Public path of a document, with WordPress's trailing slash. */
export const docPath = (linker: Linker, collection: string, doc: DocLike): string => {
  if (collection === 'pages') {
    // The page shown at "/" (path /home/) has one address: "/" (no duplicate at /home/).
    if (doc.path === HOME_PAGE_PATH) return '/'
    if (doc.path) return doc.path
    return doc.slug ? `/${doc.slug}/` : '/'
  }
  if (collection === 'posts') {
    const authorId = relId(doc.author)
    const authorName =
      doc.author && typeof doc.author === 'object' ? (doc.author as { name?: string | null }).name : undefined
    return fillStructure(linker.settings.postStructure, {
      postname: doc.slug ?? String(doc.id ?? ''),
      post_id: String(doc.id ?? ''),
      category: postCategoryPath(linker, doc),
      author: (authorId && linker.authors.get(authorId)) || (authorName ? slugify(authorName) : 'admin'),
      ...dateParts(doc.publishedAt ?? doc.createdAt, linker.timezone),
    })
  }
  if (!doc.slug) return '/'
  if (isBasedCollection(collection)) return `/${linker.settings.bases[collection]}/${doc.slug}/`
  return `/${doc.slug}/`
}

/** Category or tag archive: /{category base}/{parent/child}/, /{tag base}/{slug}/. */
export const termPath = (linker: Linker, taxonomy: 'categories' | 'tags', term: { id: number; slug: string }): string =>
  taxonomy === 'categories'
    ? `/${linker.settings.categoryBase}/${categoryPath(linker, term.id) || term.slug}/`
    : `/${linker.settings.tagBase}/${term.slug}/`

/** Admin "Preview" / Live Preview URL: the preview route turns on draft mode and redirects. */
export const previewURL = (collection: string, id: number | string | undefined | null) =>
  id ? `/next/preview?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(String(id))}` : null
