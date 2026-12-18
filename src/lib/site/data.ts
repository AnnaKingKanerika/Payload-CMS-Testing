import config from '@payload-config'
import { draftMode, headers } from 'next/headers'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type {
  CaseStudy,
  Category,
  Checklist,
  DataSheet,
  Form,
  GeneralSetting,
  Page,
  PillarPage,
  Post,
  Redirect,
  ReuseTemplate,
  SeoSetting,
  Tag,
  User,
  Webinar,
} from '@/payload-types'
import { PINTEREST_VERIFY_DEFAULT, SEO_DEFAULTS, SEO_SETTINGS_SLUG, SOCIAL_DEFAULTS } from '@/globals/SeoSettings'

import { GENERAL_SETTINGS_SLUG } from '../loginGate'
import type { SiteSeo } from './metadata'
import { setSiteDates, toDateSettings } from './siteDates'
import { BASED_COLLECTIONS, matchStructure, PERMALINKS_SLUG, toPermalinkSettings, type BasedCollection } from './permalinks'
import {
  categoryPath,
  docPath,
  HOME_PAGE_PATH,
  slugify,
  termPath,
  type ContentCollection,
  type Linker,
  type TermInfo,
} from './routes'

export const getPayloadClient = cache(async () => getPayload({ config }))

/**
 * Drafts are shown only when draft mode is on (set by /next/preview) AND the visitor is
 * still logged in to the CMS, so a leftover cookie never exposes unpublished work.
 */
export const isPreview = cache(async (): Promise<boolean> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return false
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  return Boolean(user)
})

/** Settings → General (site title, tagline, icon, language, timezone, date formats...), once per request. */
export const getGeneralSettings = cache(async (): Promise<GeneralSetting | null> => {
  const payload = await getPayloadClient()
  const general = (await payload
    .findGlobal({ slug: GENERAL_SETTINGS_SLUG, depth: 1, overrideAccess: true })
    .catch(() => null)) as GeneralSetting | null
  // Dates on the website (formatDate) follow its timezone and date format.
  setSiteDates(toDateSettings(general))
  return general
})

/** Permalink settings + category tree + timezone, loaded once per request. */
export const getLinker = cache(async (): Promise<Linker> => {
  const payload = await getPayloadClient()
  const [permalinks, general, categories] = await Promise.all([
    payload.findGlobal({ slug: PERMALINKS_SLUG, depth: 0, overrideAccess: true }).catch(() => null),
    getGeneralSettings(),
    payload.find({
      collection: 'categories',
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { slug: true, name: true, parent: true, wpId: true },
    }),
  ])
  const settings = toPermalinkSettings(permalinks as Record<string, unknown> | null)

  const authors = new Map<number, string>()
  if (settings.postStructure.includes('%author%')) {
    const { docs } = await payload.find({
      collection: 'users',
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { name: true, email: true },
    })
    for (const u of docs) authors.set(u.id, slugify(u.name || u.email.split('@')[0]))
  }

  return {
    settings,
    categories: new Map(
      (categories.docs as Category[]).map((c) => [
        c.id,
        {
          id: c.id,
          slug: c.slug,
          name: c.name,
          parent: typeof c.parent === 'object' && c.parent ? c.parent.id : (c.parent ?? null),
          wpId: c.wpId ?? null,
        } satisfies TermInfo,
      ]),
    ),
    authors,
    timezone: (general as { timezone?: string } | null)?.timezone || 'UTC',
  }
})

export type ContentDoc =
  | { collection: 'posts'; doc: Post }
  | { collection: 'pages'; doc: Page }
  | { collection: 'case-studies'; doc: CaseStudy }
  | { collection: 'checklists'; doc: Checklist }
  | { collection: 'data-sheets'; doc: DataSheet }
  | { collection: 'pillar-pages'; doc: PillarPage }
  | { collection: 'webinars'; doc: Webinar }

export type Archive = {
  taxonomy: 'categories' | 'tags'
  term: { id: number; name: string; slug: string; description?: string | null }
  page: number
  /** Path of page 1, e.g. /resources/blogs/ */
  basePath: string
}

/** An author page: /author/<slug>/[page/N/] (WordPress's author archive URLs). */
export type AuthorArchive = {
  user: User
  page: number
  /** Path of page 1, e.g. /author/sagar_uppili/ */
  basePath: string
}

export type Resolved =
  | ({ kind: 'doc' } & ContentDoc)
  | ({ kind: 'archive' } & Archive)
  | ({ kind: 'author' } & AuthorArchive)
  | { kind: 'redirect'; to: string; permanent: boolean }
  | { kind: 'not-found' }

/** Finds one document; published only, unless previewing. */
async function findOne(collection: ContentCollection, where: Where): Promise<unknown | null> {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload.find({
    collection,
    where: draft ? where : { and: [where, { _status: { equals: 'published' } }] },
    draft,
    depth: 2,
    limit: 1,
    pagination: false,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

const wrap = (collection: ContentCollection, doc: unknown): Resolved =>
  ({ kind: 'doc', collection, doc }) as Resolved

/** Splits "/resources/blogs/page/2/" into the archive path and page number. */
const splitPaging = (path: string): { path: string; page: number } => {
  const m = path.match(/^(.*\/)page\/(\d+)\/$/)
  return m ? { path: m[1], page: Math.max(1, Number(m[2])) } : { path, page: 1 }
}

/**
 * Maps a URL to its document, in WordPress's order: content type bases, pages,
 * category and tag archives, posts (by the permalink structure), then redirect rules.
 */
export const resolvePath = cache(async (segments: string[]): Promise<Resolved> => {
  const clean = segments.map((s) => decodeURIComponent(s).toLowerCase()).filter(Boolean)
  const path = `/${clean.join('/')}/`
  const linker = await getLinker()
  const { settings } = linker

  // 1. /{content type base}/{slug}/, e.g. /case-studies/{slug}/
  for (const { collection } of BASED_COLLECTIONS) {
    const prefix = `/${settings.bases[collection]}/`
    if (!path.startsWith(prefix)) continue
    const rest = path.slice(prefix.length).replace(/\/$/, '')
    if (!rest || rest.includes('/')) continue
    const doc = await findOne(collection, { slug: { equals: rest } })
    if (doc) return wrap(collection, doc)
  }

  // 2. Pages, by their full path (parent/child/). The home page lives at "/", not at /home/ too.
  if (path === HOME_PAGE_PATH) return { kind: 'redirect', to: '/', permanent: true }
  const page = await findOne('pages', { path: { equals: path } })
  if (page) return wrap('pages', page)

  // 3. Category archives: /{category base}/{parent/child}/[page/N/]
  const paged = splitPaging(path)
  const catPrefix = `/${settings.categoryBase}/`
  if (paged.path.startsWith(catPrefix) && paged.path.length > catPrefix.length) {
    const wanted = paged.path.slice(catPrefix.length).replace(/\/$/, '')
    const terms = [...linker.categories.values()]
    const exact = terms.find((t) => categoryPath(linker, t.id) === wanted)
    if (exact) {
      return {
        kind: 'archive',
        taxonomy: 'categories',
        term: await termDetails('categories', exact.id),
        page: paged.page,
        basePath: `${catPrefix}${wanted}/`,
      }
    }
    // Only the last part given (or an old parent): send to the right URL, as WordPress does.
    const leaf = terms.find((t) => t.slug === wanted.split('/').pop())
    if (leaf) {
      const to = `${catPrefix}${categoryPath(linker, leaf.id)}/${paged.page > 1 ? `page/${paged.page}/` : ''}`
      return { kind: 'redirect', to, permanent: true }
    }
  }

  // 4. Tag archives: /{tag base}/{slug}/[page/N/]
  const tagPrefix = `/${settings.tagBase}/`
  if (paged.path.startsWith(tagPrefix)) {
    const slug = paged.path.slice(tagPrefix.length).replace(/\/$/, '')
    if (slug && !slug.includes('/')) {
      const payload = await getPayloadClient()
      const { docs } = await payload.find({
        collection: 'tags',
        where: { slug: { equals: slug } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      })
      const tag = docs[0] as Tag | undefined
      if (tag) {
        return {
          kind: 'archive',
          taxonomy: 'tags',
          term: { id: tag.id, name: tag.name, slug: tag.slug, description: tag.description },
          page: paged.page,
          basePath: `${tagPrefix}${slug}/`,
        }
      }
    }
  }

  // 4b. Author pages: /author/{slug}/[page/N/]. Only for people who wrote or reviewed a published post.
  const authorMatch = paged.path.match(/^\/author\/([^/]+)\/$/)
  if (authorMatch) {
    const payload = await getPayloadClient()
    const user = (await payload.find({ collection: 'users', where: { slug: { equals: authorMatch[1] } }, depth: 1, limit: 1, overrideAccess: true })).docs[0] as User | undefined
    if (user && (await authorPostCount(user.id)) > 0) {
      return { kind: 'author', user, page: paged.page, basePath: `/author/${user.slug}/` }
    }
  }

  // 5. Posts, matched against the permalink structure. A wrong category or date redirects.
  const tokens = matchStructure(settings.postStructure, path)
  if (tokens && (tokens.postname || tokens.post_id)) {
    const where: Where = tokens.postname ? { slug: { equals: tokens.postname } } : { id: { equals: Number(tokens.post_id) } }
    const post = (await findOne('posts', where)) as Post | null
    if (post) {
      const canonical = docPath(linker, 'posts', post)
      if (canonical !== path) return { kind: 'redirect', to: canonical, permanent: true }
      return wrap('posts', post)
    }
  }

  // 6. Redirect rules (Tools → Redirects). Normally the proxy already served them (and counted the
  // hit); this is the fallback when its rule set could not be loaded, and for file-like addresses.
  const redirect = await findRedirect(path, linker)
  if (redirect) return redirect

  return { kind: 'not-found' }
})

async function termDetails(taxonomy: 'categories', id: number) {
  const payload = await getPayloadClient()
  const term = (await payload.findByID({ collection: taxonomy, id, depth: 0, overrideAccess: true })) as Category
  return { id: term.id, name: term.name, slug: term.slug, description: term.description }
}

/** Pattern (regex) redirects, compiled once per request. Invalid patterns are skipped. */
const getPatternRedirects = cache(async () => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { and: [{ isPattern: { equals: true } }, { enabled: { not_equals: false } }, { type: { not_equals: '410' } }] },
    depth: 0,
    limit: 500,
    // Pos order (lower first), then the older rule: as the proxy (src/lib/redirects/rules.ts).
    sort: ['position', 'createdAt'],
    pagination: false,
    overrideAccess: true,
  })
  return (docs as Redirect[]).flatMap((rule) => {
    try {
      return [{ rule, re: new RegExp(rule.from, 'i') }]
    } catch {
      return []
    }
  })
})

/** The first pattern rule matching the path (with or without its last "/"), "To" with $1… filled in. */
async function findPatternRedirect(path: string, bare: string): Promise<Resolved | null> {
  for (const { rule, re } of await getPatternRedirects()) {
    if (rule.to?.type !== 'custom' || !rule.to.url) continue
    const subject = re.test(path) ? path : re.test(bare) ? bare : null
    if (subject === null) continue
    const to = subject.replace(re, rule.to.url)
    if (to && to !== path && to !== bare) return { kind: 'redirect', to, permanent: rule.type === '301' || rule.type === '308' }
  }
  return null
}

async function findRedirect(path: string, linker: Linker): Promise<Resolved | null> {
  const payload = await getPayloadClient()
  const bare = path.replace(/\/$/, '')
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { and: [{ or: [{ from: { equals: path } }, { from: { equals: bare } }] }, { isPattern: { not_equals: true } }, { enabled: { not_equals: false } }, { type: { not_equals: '410' } }] },
    depth: 2,
    limit: 1,
    sort: ['position', 'createdAt'],
    pagination: false,
    overrideAccess: true,
  })
  const rule = docs[0] as Redirect | undefined
  // No exact rule: WordPress-style pattern rules (Redirection's regex), in the order they were added.
  if (!rule?.to) return findPatternRedirect(path, bare)
  let to: string | null = null
  if (rule.to.type === 'custom') to = rule.to.url ?? null
  else if (rule.to.reference && typeof rule.to.reference.value === 'object') {
    to = docPath(linker, rule.to.reference.relationTo, rule.to.reference.value as never)
  }
  if (!to || to === path) return null
  return { kind: 'redirect', to, permanent: rule.type === '301' || rule.type === '308' }
}

/** The listing (category archive) each content type belongs to, by category slug. */
const LISTING_CATEGORY: Record<BasedCollection, string> = {
  'case-studies': 'case-studies',
  checklists: 'checklists',
  'data-sheets': 'datasheets',
  'pillar-pages': 'knowledge-hub',
  webinars: 'events-and-webinars',
}

/**
 * The middle breadcrumb of a content type's item (Home > {listing} > title): the listing's name and
 * address, taken from its category, so a renamed listing updates every breadcrumb.
 */
export const getListingCrumb = cache(async (collection: BasedCollection): Promise<{ label: string; href: string } | null> => {
  const linker = await getLinker()
  const term = [...linker.categories.values()].find((c) => c.slug === LISTING_CATEGORY[collection])
  return term ? { label: term.name, href: termPath(linker, 'categories', term) } : null
})

/** The page shown at "/": a page with the path /home/, if there is one. */
export const getHomePage = cache(async () => (await findOne('pages', { path: { equals: HOME_PAGE_PATH } })) as Page | null)

/** Latest published items of a content type, for listings. */
export async function latest<C extends ContentCollection>(collection: C, limit: number, where?: Where, page = 1) {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const published: Where = { _status: { equals: 'published' } }
  return payload.find({
    collection,
    where: draft ? (where ?? {}) : where ? { and: [where, published] } : published,
    draft,
    depth: 1,
    limit,
    page,
    sort: '-publishedAt',
    overrideAccess: true,
  })
}

/** Published posts a person wrote or reviewed (what their author page lists). */
export const authorPostsWhere = (userId: number): Where => ({ or: [{ author: { equals: userId } }, { reviewed_by: { equals: userId } }] })

export async function authorPostCount(userId: number): Promise<number> {
  const payload = await getPayloadClient()
  const { totalDocs } = await payload.count({
    collection: 'posts',
    where: { and: [authorPostsWhere(userId), { _status: { equals: 'published' } }] },
    overrideAccess: true,
  })
  return totalDocs
}

/** A category and all its sub-categories (WordPress archives include child categories). */
export const withDescendants = (linker: Linker, id: number): number[] => {
  const ids = [id]
  for (let i = 0; i < ids.length; i++) {
    for (const t of linker.categories.values()) if (t.parent === ids[i] && !ids.includes(t.id)) ids.push(t.id)
  }
  return ids
}

// ---------------------------------------------------------------------------
// Reuse Templates (header, footer): one published template per type is used on every page.
// ---------------------------------------------------------------------------
export type TemplateType = 'header' | 'footer'

/** Set by /next/preview when an editor previews a Reuse Template, so the site shows that one. */
export const TEMPLATE_PREVIEW_COOKIE = 'kc-template-preview'

type ReuseTemplateDoc = {
  id: number
  templateType: TemplateType
  header?: Record<string, unknown> | null
  footer?: Record<string, unknown> | null
}

/** The header and footer for this request (the previewed draft while an editor previews one). */
export const getSiteTemplates = cache(async (): Promise<Record<TemplateType, ReuseTemplateDoc | null>> => {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  let previewed: ReuseTemplateDoc | null = null
  if (draft) {
    const { cookies } = await import('next/headers')
    const id = (await cookies()).get(TEMPLATE_PREVIEW_COOKIE)?.value
    if (id) {
      previewed = (await payload
        .findByID({ collection: 'reuse-templates', id, draft: true, depth: 1, overrideAccess: true })
        .catch(() => null)) as ReuseTemplateDoc | null
    }
  }
  const pick = async (type: TemplateType): Promise<ReuseTemplateDoc | null> => {
    if (previewed?.templateType === type) return previewed
    const { docs } = await payload.find({
      collection: 'reuse-templates',
      where: draft
        ? { and: [{ templateType: { equals: type } }, { isDefault: { equals: true } }] }
        : { and: [{ templateType: { equals: type } }, { isDefault: { equals: true } }, { _status: { equals: 'published' } }] },
      draft,
      depth: 1,
      limit: 1,
      sort: '-updatedAt',
      overrideAccess: true,
    })
    return (docs[0] as ReuseTemplateDoc | undefined) ?? null
  }
  const [header, footer] = await Promise.all([pick('header'), pick('footer')])
  return { header, footer }
})

// ---------------------------------------------------------------------------
// Listing page templates (Reuse Templates > Listing page): used on the category archives they name.
// ---------------------------------------------------------------------------
export type ListingTemplate = NonNullable<ReuseTemplate['listing']>

const relIds = (value: unknown): number[] =>
  (Array.isArray(value) ? value : [])
    .map((v) => Number(v && typeof v === 'object' ? (v as { id?: unknown }).id : v))
    .filter((n) => Number.isFinite(n))

/** The listing template for a category archive (the previewed draft while an editor previews one). */
export const getListingTemplate = cache(async (categoryId: number): Promise<ListingTemplate | null> => {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  if (draft) {
    const { cookies } = await import('next/headers')
    const id = (await cookies()).get(TEMPLATE_PREVIEW_COOKIE)?.value
    if (id) {
      const doc = (await payload
        .findByID({ collection: 'reuse-templates', id, draft: true, depth: 1, overrideAccess: true })
        .catch(() => null)) as { templateType?: string; listing?: Record<string, unknown> | null } | null
      if (doc?.templateType === 'listing' && relIds(doc.listing?.categories).includes(categoryId)) {
        return doc.listing as ListingTemplate
      }
    }
  }
  const { docs } = await payload.find({
    collection: 'reuse-templates',
    where: {
      and: [
        { templateType: { equals: 'listing' } },
        { 'listing.categories': { in: [categoryId] } },
        ...(draft ? [] : [{ _status: { equals: 'published' } }]),
      ],
    },
    draft,
    // depth 1: the banner and form images come with their URLs.
    depth: 1,
    limit: 1,
    sort: '-updatedAt',
    overrideAccess: true,
  })
  const doc = docs[0] as { listing?: ListingTemplate | null } | undefined
  return doc?.listing ?? null
})

// ---------------------------------------------------------------------------
// Post page templates (Reuse Templates > Post page): the layout of posts in the categories they name.
// ---------------------------------------------------------------------------
export type SingleTemplate = NonNullable<ReuseTemplate['single']>

/**
 * The post page template for a post, from its categories (the previewed draft while an editor
 * previews one). Only the layout changes: the post's URL is worked out elsewhere, as before.
 */
export const getSingleTemplate = cache(async (categoryIds: number[]): Promise<SingleTemplate | null> => {
  if (!categoryIds.length) return null
  const payload = await getPayloadClient()
  const draft = await isPreview()
  if (draft) {
    const { cookies } = await import('next/headers')
    const id = (await cookies()).get(TEMPLATE_PREVIEW_COOKIE)?.value
    if (id) {
      const doc = (await payload
        .findByID({ collection: 'reuse-templates', id, draft: true, depth: 1, overrideAccess: true })
        .catch(() => null)) as { templateType?: string; single?: Record<string, unknown> | null } | null
      if (doc?.templateType === 'single' && relIds(doc.single?.categories).some((c) => categoryIds.includes(c))) {
        return doc.single as SingleTemplate
      }
    }
  }
  const { docs } = await payload.find({
    collection: 'reuse-templates',
    where: {
      and: [
        { templateType: { equals: 'single' } },
        { 'single.categories': { in: categoryIds } },
        ...(draft ? [] : [{ _status: { equals: 'published' } }]),
      ],
    },
    draft,
    depth: 1,
    limit: 20,
    sort: '-updatedAt',
    overrideAccess: true,
  })
  // Several templates can match (a post in two categories): the highest Priority wins, then the
  // most recently updated one.
  const best = (docs as { single?: SingleTemplate | null }[])
    .filter((d) => d.single)
    .sort((a, b) => ((b.single as { priority?: number | null }).priority ?? 0) - ((a.single as { priority?: number | null }).priority ?? 0))[0]
  return best?.single ?? null
})

/** Published terms of a taxonomy for the listing filters, A to Z. */
export const getTerms = cache(async (taxonomy: 'industries' | 'services' | 'domains') => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: taxonomy, depth: 0, limit: 200, sort: 'name', overrideAccess: true, pagination: false })
  return docs.map((d) => ({ id: d.id as number, name: String(d.name), slug: String(d.slug ?? '') })).filter((t) => t.slug)
})

/** Content of a "Reusable block" (Reuse Templates): published, or the draft while previewing. */
export type ReusableBlockData = { content: unknown | null; sections: unknown[] }

export const getReusableBlock = cache(async (id: number): Promise<ReusableBlockData | null> => {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const doc = (await payload
    .findByID({ collection: 'reuse-templates', id, depth: 2, draft, overrideAccess: true })
    .catch(() => null)) as { templateType?: string; _status?: string; block?: { content?: unknown; sections?: unknown[] | null } | null } | null
  if (!doc || doc.templateType !== 'block' || (!draft && doc._status !== 'published')) return null
  return { content: doc.block?.content ?? null, sections: doc.block?.sections ?? [] }
})

/** Elementor id of kanerika.com's "Get Started form" section, kept on its Reusable block (Reuse Templates). */
export const GET_STARTED_WP_ID = 662

/**
 * The sections of the "Get Started form" Reusable block (the "Let’s Transform Your Business" form
 * shown on pages, blog posts, listing pages and case studies). Empty while that block has no
 * sections: the site then shows the older Reusable Container (src/sections/RenderSections.tsx).
 */
export const getGetStartedSections = cache(async (): Promise<unknown[]> => {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload
    .find({
      collection: 'reuse-templates',
      where: { and: [{ templateType: { equals: 'block' } }, { 'block.elementor.wpId': { equals: GET_STARTED_WP_ID } }] },
      sort: 'id',
      limit: 1,
      depth: 2,
      draft,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] as unknown[] }))
  const doc = docs[0] as { _status?: string; block?: { sections?: unknown[] | null } | null } | undefined
  if (!doc || (!draft && doc._status !== 'published')) return []
  return doc.block?.sections ?? []
})

/** Webinar Statuses a webinar needs for the header's "upcoming webinar" card. */
const UPCOMING_WEBINAR_STATUSES = ['on-going', 'webinar']

/**
 * The header's webinar card: the published webinar with both statuses above whose Webinar Date is
 * today or later, the closest date first. When it is switched to "On Demand" (On-Going unticked)
 * or its date passes, the next one takes its place. Null when there is none.
 */
export const getUpcomingWebinar = cache(async (): Promise<Webinar | null> => {
  const payload = await getPayloadClient()
  const statuses = await payload.find({
    collection: 'webinar-statuses',
    where: { slug: { in: UPCOMING_WEBINAR_STATUSES } },
    depth: 0,
    limit: 10,
    overrideAccess: true,
  })
  const ids = statuses.docs.map((s) => s.id)
  if (ids.length < UPCOMING_WEBINAR_STATUSES.length) return null
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const found = await payload.find({
    collection: 'webinars',
    where: {
      and: [{ _status: { equals: 'published' } }, { webinar_date: { greater_than_equal: today.toISOString() } }, { webinarStatus: { in: ids } }],
    },
    depth: 1,
    limit: 20,
    sort: 'webinar_date',
    overrideAccess: true,
  })
  const has = (w: Webinar, id: number) => (w.webinarStatus ?? []).some((s) => (typeof s === 'object' ? s.id : s) === id)
  return (found.docs as Webinar[]).find((w) => ids.every((id) => has(w, id))) ?? null
})

/** SEO plugin settings (Tools → Payload SEO), with defaults for empty values. */
export const getSeoSettings = cache(async (): Promise<SiteSeo> => {
  const payload = await getPayloadClient()
  const [s, general] = await Promise.all([
    payload.findGlobal({ slug: SEO_SETTINGS_SLUG, depth: 1, overrideAccess: true }).catch(() => null) as Promise<SeoSetting | null>,
    getGeneralSettings(),
  ])
  const icon = general?.siteIcon && typeof general.siteIcon === 'object' ? general.siteIcon : null
  return {
    // The SEO site name wins; empty: Settings → General "Site Title".
    siteName: s?.siteName?.trim() || general?.siteTitle?.trim() || SEO_DEFAULTS.siteName,
    tagline: general?.tagline?.trim() || null,
    language: general?.siteLanguage || 'en-US',
    siteIcon: icon ? (icon.sizes?.thumbnail?.url ?? icon.url ?? null) : null,
    separator: s?.separator || SEO_DEFAULTS.separator,
    twitterHandle: s?.twitterHandle?.trim() || SEO_DEFAULTS.twitterHandle,
    defaultDescription: s?.defaultDescription?.trim() || null,
    defaultImage: s?.defaultImage && typeof s.defaultImage === 'object' ? (s.defaultImage.sizes?.large?.url ?? s.defaultImage.url ?? null) : null,
    // Settings > General "Discourage search engines" (the old SEO Settings box still counts).
    noindexSite: Boolean(general?.discourageSearchEngines || s?.noindexSite),
    // Social Profiles tab: the company pages (Organization "sameAs"). Unsaved: kanerika.com's.
    profiles: [
      ...(['linkedin', 'instagram', 'youtube', 'facebook'] as const).map((k) => (s?.[k] === undefined || s?.[k] === null ? SOCIAL_DEFAULTS[k] : s[k]?.trim())),
      ...(s?.otherProfiles ?? '').split(/\s+/),
    ].filter((u): u is string => Boolean(u && /^https?:\/\//i.test(u))),
    autoSchema: s?.autoSchema !== false,
    siteSchema: s?.siteSchema ?? null,
    schemaRules: (s?.schemaRules ?? [])
      .filter((r) => r.active !== false && r.code?.trim())
      .map((r) => ({
        name: r.name ?? '',
        code: r.code ?? '',
        contentTypes: (r.contentTypes ?? []) as string[],
        includePaths: r.includePaths ?? null,
        excludePaths: r.excludePaths ?? null,
      })),
    robotsTxt: s?.robotsTxt ?? null,
    llmsTxt: s?.llmsTxt ?? null,
    verification: {
      google: s?.googleVerification?.trim() || null,
      bing: s?.bingVerification?.trim() || null,
      pinterest: s?.pinterestVerification === undefined || s?.pinterestVerification === null ? PINTEREST_VERIFY_DEFAULT : s.pinterestVerification.trim() || null,
      yandex: s?.yandexVerification?.trim() || null,
      baidu: s?.baiduVerification?.trim() || null,
      facebook: s?.facebookVerification?.trim() || null,
    },
  }
})

/** A Form Builder form (Payload Form → All Forms) for the "Form" block, with its redirect page loaded. */
export const getForm = cache(async (id: number): Promise<Form | null> => {
  const payload = await getPayloadClient()
  return (await payload.findByID({ collection: 'forms', id, depth: 1, overrideAccess: true }).catch(() => null)) as Form | null
})
