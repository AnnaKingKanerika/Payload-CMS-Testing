/**
 * WordPress-style permalink settings (Settings > Permalinks). Pure functions only:
 * shared by the Permalinks global, the website's URL builder and its URL resolver.
 */

export const PERMALINKS_SLUG = 'permalinks'

/** Content types with a fixed URL base, like WordPress custom post type "rewrite slugs". */
export type BasedCollection = 'case-studies' | 'checklists' | 'data-sheets' | 'pillar-pages' | 'webinars'

export const BASED_COLLECTIONS: { collection: BasedCollection; label: string; field: string; default: string }[] = [
  { collection: 'case-studies', label: 'Case Studies', field: 'caseStudiesBase', default: 'case-studies' },
  { collection: 'checklists', label: 'Checklists', field: 'checklistsBase', default: 'checklists' },
  { collection: 'data-sheets', label: 'Data Sheets', field: 'dataSheetsBase', default: 'datasheets' },
  { collection: 'pillar-pages', label: 'Pillar Pages', field: 'pillarPagesBase', default: 'knowledge-hub' },
  { collection: 'webinars', label: 'Webinars', field: 'webinarsBase', default: 'events-and-webinars' },
]

export type PermalinkSettings = {
  /** Post URL pattern, always starting and ending with "/", e.g. "/%category%/%postname%/". */
  postStructure: string
  categoryBase: string
  tagBase: string
  bases: Record<BasedCollection, string>
}

/** The structures WordPress offers as radio buttons ("Plain" needs query strings and is left out). */
export const STRUCTURE_PRESETS = {
  'day-name': '/%year%/%monthnum%/%day%/%postname%/',
  'month-name': '/%year%/%monthnum%/%postname%/',
  numeric: '/archives/%post_id%/',
  'post-name': '/%postname%/',
} as const

export type StructureChoice = keyof typeof STRUCTURE_PRESETS | 'custom'

/** kanerika.com's current settings. */
export const DEFAULT_CUSTOM_STRUCTURE = '/%category%/%postname%/'
export const DEFAULT_CATEGORY_BASE = 'resources'
export const DEFAULT_TAG_BASE = 'tag'

/** WordPress's "Available tags". */
export const PERMALINK_TAGS = [
  '%year%',
  '%monthnum%',
  '%day%',
  '%hour%',
  '%minute%',
  '%second%',
  '%post_id%',
  '%postname%',
  '%category%',
  '%author%',
] as const

/** First URL segments the website itself uses. */
const RESERVED = ['admin', 'api', 'next', '_next', 'brand', 'media', 'page', 'favicon.ico', 'robots.txt', 'sitemap.xml']

const SEGMENT = /^[a-z0-9][a-z0-9-]*$/

/** "/Resources/" -> "resources", "topics / sub" -> "topics/sub". */
export const normaliseBase = (value: unknown): string =>
  typeof value === 'string'
    ? value
        .trim()
        .toLowerCase()
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean)
        .join('/')
    : ''

export const validateBase = (value: unknown): true | string => {
  const base = normaliseBase(value)
  if (!base) return true
  if (!base.split('/').every((s) => SEGMENT.test(s))) {
    return 'Use lowercase letters, numbers and hyphens, e.g. "resources". Separate levels with "/".'
  }
  if (RESERVED.includes(base.split('/')[0])) return `"${base.split('/')[0]}" is used by the site itself.`
  return true
}

/** "%category%/%postname%" -> "/%category%/%postname%/". */
export const normaliseStructure = (value: unknown): string => {
  if (typeof value !== 'string' || !value.trim()) return ''
  const s = value.trim().replace(/\/{2,}/g, '/')
  return `/${s.replace(/^\/+|\/+$/g, '')}/`
}

export const validateStructure = (value: unknown): true | string => {
  const s = normaliseStructure(value)
  if (!s) return 'Enter a structure, e.g. /%category%/%postname%/'
  const tags: string[] = s.match(/%[a-z_]+%/g) ?? []
  const unknown = tags.filter((t) => !(PERMALINK_TAGS as readonly string[]).includes(t))
  if (unknown.length) return `Unknown tag: ${unknown.join(', ')}. Use the available tags below.`
  if (!tags.includes('%postname%') && !tags.includes('%post_id%')) {
    return 'The structure must contain %postname% or %post_id%, so each post has its own URL.'
  }
  if (new Set(tags).size !== tags.length) return 'Use each tag only once.'
  const literal = s.replace(/%[a-z_]+%/g, 'x')
  if (!/^[a-z0-9/_.-]+$/i.test(literal)) return 'Use only letters, numbers, hyphens and slashes between the tags.'
  if (RESERVED.includes(s.split('/')[1])) return `"${s.split('/')[1]}" is used by the site itself.`
  return true
}

/** Stored global document -> settings the website uses. Missing values fall back to WordPress defaults. */
export const toPermalinkSettings = (doc: Record<string, unknown> | null | undefined): PermalinkSettings => {
  const choice = (doc?.structure as StructureChoice | undefined) ?? 'custom'
  const postStructure =
    choice === 'custom'
      ? normaliseStructure(doc?.customStructure) || DEFAULT_CUSTOM_STRUCTURE
      : STRUCTURE_PRESETS[choice] ?? DEFAULT_CUSTOM_STRUCTURE
  const bases = doc?.bases as Record<string, unknown> | undefined
  return {
    postStructure,
    // An empty base means WordPress's default, as in WordPress.
    categoryBase: normaliseBase(doc?.categoryBase ?? DEFAULT_CATEGORY_BASE) || 'category',
    tagBase: normaliseBase(doc?.tagBase ?? DEFAULT_TAG_BASE) || 'tag',
    bases: Object.fromEntries(
      BASED_COLLECTIONS.map((b) => [b.collection, normaliseBase(bases?.[b.field]) || b.default]),
    ) as Record<BasedCollection, string>,
  }
}

export const DEFAULT_PERMALINKS = toPermalinkSettings(null)

/** Values that fill a post's structure. */
export type PostTokens = {
  postname: string
  post_id: string
  category: string
  author: string
  year: string
  monthnum: string
  day: string
  hour: string
  minute: string
  second: string
}

export const fillStructure = (structure: string, tokens: PostTokens): string =>
  structure.replace(/%([a-z_]+)%/g, (_, key: keyof PostTokens) => tokens[key] ?? '')

const TAG_PATTERNS: Record<string, string> = {
  year: '(\\d{4})',
  monthnum: '(\\d{2})',
  day: '(\\d{2})',
  hour: '(\\d{2})',
  minute: '(\\d{2})',
  second: '(\\d{2})',
  post_id: '(\\d+)',
  postname: '([^/]+)',
  // Categories can be nested: parent/child.
  category: '((?:[^/]+/)*[^/]+)',
  author: '([^/]+)',
}

/** Matches a URL path against the post structure; returns the tag values or null. */
export const matchStructure = (structure: string, path: string): Partial<PostTokens> | null => {
  const keys: string[] = []
  const source = structure
    .split(/(%[a-z_]+%)/)
    .map((part) => {
      const tag = part.match(/^%([a-z_]+)%$/)?.[1]
      if (tag && TAG_PATTERNS[tag]) {
        keys.push(tag)
        return TAG_PATTERNS[tag]
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    })
    .join('')
  const m = new RegExp(`^${source}$`).exec(path)
  if (!m) return null
  return Object.fromEntries(keys.map((k, i) => [k, m[i + 1]])) as Partial<PostTokens>
}
