/**
 * WordPress-style list screen (edit.php): shared types, column definitions and URL parameters.
 * No Payload runtime imports: used by the server view and its client part.
 */

/** Set by createContentType on each content collection (admin.custom.wpList). */
export type WPListConfig = {
  hasAuthor: boolean
  hasExcerpt: boolean
  /** Authors can "Submit for Review" (reviewStatus field): Pending tab and badges. */
  hasReview?: boolean
  taxonomies: { field: string; label: string; relationTo: string }[]
}

export type ColumnKey = string

/**
 * Per-collection list extras that need no new database field:
 *   filterFields   taxonomies offered as dropdown filters (default: Categories, else the first one)
 *   eventDateField a date shown as a sortable "Event date" column (Webinars)
 *   hasParent      hierarchical (Pages): Parent column, "sort by hierarchy", Parent in Quick Edit
 *   searchPath     search also matches the URL path (Pages)
 */
export type ListExtras = {
  filterFields: string[]
  eventDateField?: string
  hasParent: boolean
  searchPath: boolean
}

const EXTRAS: Record<string, Partial<ListExtras>> = {
  webinars: { filterFields: ['webinarStatus'], eventDateField: 'webinar_date' },
  'case-studies': { filterFields: ['industries', 'services'] },
  pages: { hasParent: true, searchPath: true },
}

export const extrasFor = (collection: string, cfg: WPListConfig): ListExtras => {
  const own = EXTRAS[collection] ?? {}
  const fields = cfg.taxonomies.map((t) => t.field)
  const fallback = fields.includes('categories') ? ['categories'] : fields.slice(0, 1)
  return {
    filterFields: (own.filterFields ?? fallback).filter((f) => fields.includes(f)),
    eventDateField: own.eventDateField,
    hasParent: Boolean(own.hasParent),
    searchPath: Boolean(own.searchPath),
  }
}

export type ColumnDef = {
  key: ColumnKey
  label: string
  /** Shown until the user changes Screen Options. */
  defaultOn: boolean
}

/** Saved per user and collection, as WordPress saves Screen Options. */
export type ListPrefs = {
  hidden: ColumnKey[]
  perPage: number
  mode: 'compact' | 'extended'
}

export const listPrefKey = (collection: string) => `kc-list-${collection}`

export const DEFAULT_PER_PAGE = 20
export const MAX_PER_PAGE = 999

/** Taxonomies WordPress shows by default (Industries and Services are off in the screenshot). */
const DEFAULT_OFF = new Set(['industries', 'services'])

export const columnsFor = (cfg: WPListConfig, extras?: ListExtras): ColumnDef[] => [
  ...(extras?.hasParent ? [{ key: 'parent', label: 'Parent', defaultOn: true }] : []),
  ...(cfg.hasAuthor ? [{ key: 'author', label: 'Author', defaultOn: true }] : []),
  ...cfg.taxonomies.map((t) => ({ key: t.field, label: t.label, defaultOn: !DEFAULT_OFF.has(t.field) })),
  ...(extras?.eventDateField ? [{ key: 'eventDate', label: 'Event date', defaultOn: true }] : []),
  { key: 'date', label: 'Date', defaultOn: true },
  { key: 'seoTitle', label: 'SEO Title', defaultOn: false },
  { key: 'metaDesc', label: 'Meta Desc.', defaultOn: false },
]

export const normalisePrefs = (value: unknown, columns: ColumnDef[]): ListPrefs => {
  const v = (value ?? {}) as Partial<ListPrefs>
  const perPage = Math.min(MAX_PER_PAGE, Math.max(1, Math.floor(Number(v.perPage) || DEFAULT_PER_PAGE)))
  return {
    hidden: Array.isArray(v.hidden) ? v.hidden : columns.filter((c) => !c.defaultOn).map((c) => c.key),
    perPage,
    mode: v.mode === 'extended' ? 'extended' : 'compact',
  }
}

/** URL parameters, named as in WordPress where they exist. */
export type ListQuery = {
  /** pending: WordPress's "Pending" (authors' drafts submitted for review). */
  status: 'all' | 'mine' | 'publish' | 'future' | 'draft' | 'pending' | 'trash'
  /** Yoast's "Cornerstone content" view (?yoast_filter=cornerstone). */
  cornerstone: boolean
  s: string
  /** Month, "YYYYMM". */
  m: string
  author: string
  /** Taxonomy filters: field name -> term id. */
  terms: Record<string, string>
  paged: number
  /** event: the Event date column (Webinars); hierarchy: parent tree, then order and title (Pages). */
  orderby: 'date' | 'title' | 'modified' | 'event' | 'hierarchy'
  order: 'asc' | 'desc'
}

const ORDERBY: ListQuery['orderby'][] = ['date', 'title', 'modified', 'event', 'hierarchy']

type Params = Record<string, string | string[] | undefined> | undefined

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export const parseQuery = (params: Params, cfg: WPListConfig): ListQuery => {
  const p = params ?? {}
  const status = one(p.post_status)
  const orderby = one(p.orderby)
  return {
    status: status === 'mine' || status === 'publish' || status === 'future' || status === 'draft' || status === 'pending' || status === 'trash' ? status : 'all',
    cornerstone: one(p.yoast_filter) === 'cornerstone',
    s: one(p.s).trim(),
    m: /^\d{6}$/.test(one(p.m)) ? one(p.m) : '',
    author: /^\d+$/.test(one(p.author)) ? one(p.author) : '',
    terms: Object.fromEntries(
      cfg.taxonomies.map((t) => [t.field, one(p[t.field])]).filter(([, v]) => /^\d+$/.test(v)),
    ),
    paged: Math.max(1, Math.floor(Number(one(p.paged)) || 1)),
    orderby: (ORDERBY as string[]).includes(orderby) ? (orderby as ListQuery['orderby']) : 'date',
    order: one(p.order) === 'asc' ? 'asc' : 'desc',
  }
}

/** Builds the query string for a link, dropping defaults. */
export const toSearch = (q: ListQuery, change: Partial<ListQuery> = {}): string => {
  const n = { ...q, ...change }
  const out = new URLSearchParams()
  if (n.status !== 'all') out.set('post_status', n.status)
  if (n.cornerstone) out.set('yoast_filter', 'cornerstone')
  if (n.s) out.set('s', n.s)
  if (n.m) out.set('m', n.m)
  if (n.author) out.set('author', n.author)
  for (const [k, v] of Object.entries(n.terms)) if (v) out.set(k, v)
  if (n.orderby !== 'date' || n.order !== 'desc') {
    out.set('orderby', n.orderby)
    out.set('order', n.order)
  }
  if (n.paged > 1) out.set('paged', String(n.paged))
  const s = out.toString()
  return s ? `?${s}` : ''
}

/** One table row, as sent to the client. */
export type Row = {
  id: string
  title: string
  slug: string
  /** scheduled: a draft that a job publishes at scheduledAt (WordPress's Scheduled). */
  status: 'draft' | 'published' | 'scheduled'
  /** Published, with saved edits that are not live yet (the editor's "Changed"). */
  changed?: boolean
  /** Submitted for review by its author (newest version), not published since. */
  pending?: boolean
  /** ISO dates for Quick Edit. */
  publishedAt?: string
  scheduledAt?: string
  excerpt?: string
  editHref: string
  /** Public URL (published) or preview URL (draft). */
  viewHref: string | null
  author?: { id: string; name: string } | null
  /** Pages: the parent page. */
  parent?: { id: string; name: string; editHref: string } | null
  /** Pages sorted by hierarchy: nesting level, shown as "— " before the title. */
  depth?: number
  /** Webinars: the event date (ISO). */
  eventDate?: string
  terms: Record<string, { id: string; name: string }[]>
  /** iso: shown in the user's time zone in the browser (LocalTime); value: fallback text. */
  date: { label: string; value: string; iso?: string }
  seoTitle?: string
  metaDesc?: string
  /** Marked "This article is cornerstone content" in its SEO box. */
  cornerstone?: boolean
  /** The logged-in user may edit / trash this row (authors: only their own). */
  canUpdate: boolean
  canDelete: boolean
  /** When it was moved to the Trash. */
  trashedAt?: string
}

export type ListData = {
  collection: string
  singular: string
  plural: string
  newHref: string | null
  baseHref: string
  query: ListQuery
  counts: { all: number; mine?: number; publish: number; future: number; draft: number; pending?: number; trash: number; cornerstone: number }
  rows: Row[]
  totalDocs: number
  totalPages: number
  columns: ColumnDef[]
  prefs: ListPrefs
  months: { value: string; label: string }[]
  /** Dropdown filters (Categories, or the collection's own, see extrasFor). Child terms are indented. */
  termFilters: { field: string; label: string; options: { id: string; name: string }[] }[]
  /** Choices for Quick Edit's extra fields; a field is offered only when its list is set. */
  quickEdit: {
    /** Editors and administrators only. */
    authors?: { id: string; name: string }[]
    categories?: { id: string; name: string }[]
    /** Tags are typed as names, separated by commas (as in WordPress). */
    hasTags: boolean
    parents?: { id: string; name: string }[]
    /** Pages: Template choices (Bulk Edit). */
    templates?: { id: string; name: string }[]
  }
  hasEventDate: boolean
  hasParent: boolean
  /** Labels of active filters coming from links (author or a taxonomy term). */
  activeFilterLabels: string[]
  hasAuthor: boolean
  canCreate: boolean
  canDelete: boolean
  canUpdate: boolean
}
