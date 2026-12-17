import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Config, GlobalAfterChangeHook, Payload, PayloadRequest, Plugin } from 'payload'

import { purgePage, purgeRedirects, purgeSection, purgeWholeSite } from './cachePurge'
import { PERMALINKS_SLUG } from './permalinks'
import { contentCollections, docPath, termPath, type ContentCollection } from './routes'

/**
 * Website pages are cached (built once, then served from Vercel's network) and rebuilt when content
 * changes. After a save this plugin clears only what the change can show on:
 *
 * - a blog, case study, webinar, checklist, data sheet or pillar page: its own page (old and new
 *   address), its listing page, its category pages, the home page and the sitemap. Other places that
 *   show it (related items) catch up when pages rebuild on their own, every hour;
 * - a page: that page; the whole website when its title, address or parent changes, or it is
 *   published / unpublished (menus and child pages show those);
 * - a new image in Media: nothing (no page uses it yet); an edited or deleted one: the whole website;
 * - anything else (header, footer, menus, Reuse Templates, popups, settings...): the whole website.
 *
 * Nothing is cleared for draft saves (Save Draft, autosave: the admin sends ?draft=true) or for saves
 * that change nothing. Admin bar → Clear cache clears by hand (src/components/admin/CacheMenu).
 */

/** Collections that never show on the website. */
const NOT_ON_SITE = new Set([
  'form-submissions',
  'payload-form-submissions',
  // Form Builder entries and topics (src/plugins): a new submission must not rebuild every page.
  'form-entries',
  'form-categories',
  // Redirects clear their own rule set (payload.config.ts); they never show inside a page.
  'redirects',
  'exports',
  'imports',
  'payload-locked-documents',
  'payload-preferences',
  'payload-migrations',
  'payload-jobs',
])

/** Bookkeeping that changes on every save, or never shows on the site. */
const VOLATILE = new Set(['updatedAt', 'createdAt', 'sessions', 'loginAttempts', 'lockUntil', 'resetPasswordToken', 'resetPasswordExpiration', 'salt', 'hash', 'lastLoginAt', 'resetPasswordRequestedAt'])

const isDraftSave = (req: PayloadRequest | undefined) => {
  const draft = (req?.query as Record<string, unknown> | undefined)?.draft
  return draft === 'true' || draft === true
}

const strip = (doc: unknown): string =>
  JSON.stringify(doc ?? {}, (key, value) => (VOLATILE.has(key) ? undefined : value))

const changed = (doc: unknown, previous: unknown) => strip(doc) !== strip(previous)

type Doc = Record<string, unknown>
const published = (d: Doc | undefined) => d?._status === 'published' || (d !== undefined && !('_status' in d))
const relIds = (v: unknown): number[] =>
  (Array.isArray(v) ? v : []).map((x) => (x && typeof x === 'object' ? (x as { id?: unknown }).id : x)).filter((x): x is number => typeof x === 'number')

/** Clears one published document's pages (both versions when its address changed). */
async function purgeDoc(collection: ContentCollection, docs: Doc[]): Promise<string[]> {
  // Loaded here: data.ts reads the Payload config, which loads this file.
  const { getLinker, getListingCrumb } = await import('./data')
  const linker = await getLinker()
  const pages = new Set<string>()
  const sections = new Set<string>()
  for (const d of docs) {
    pages.add(docPath(linker, collection, d as never))
    for (const id of relIds(d.categories)) {
      const term = linker.categories.get(id)
      if (term) sections.add(termPath(linker, 'categories', term))
    }
  }
  if (collection !== 'pages') {
    const listing = await getListingCrumb(collection as never).catch(() => null)
    if (listing) sections.add(listing.href)
    pages.add('/')
  }
  pages.add('/sitemap.xml')
  pages.forEach(purgePage)
  sections.forEach(purgeSection)
  return [...pages, ...[...sections].map((s) => `${s}*`)]
}

// deletedAt: moving a page to the Trash must also drop it from menus and child-page lists.
const PAGE_KEYS = ['title', 'slug', 'path', 'parent', '_status', 'deletedAt']

async function afterSave(payload: Payload, collection: string, doc: Doc, previous: Doc | undefined, operation: 'create' | 'update' | 'delete') {
  const whole = (why: string) => purgeWholeSite() && payload.logger.info(`Cache: whole website cleared (${collection} #${String(doc.id)}: ${why})`)
  if ((contentCollections as string[]).includes(collection)) {
    // Redirects that point at a page follow its address: refresh them now, not after 5 minutes.
    if (operation === 'delete' || doc.slug !== previous?.slug || doc.path !== previous?.path || doc.deletedAt !== previous?.deletedAt) purgeRedirects()
    const shown = [doc, previous].filter((d): d is Doc => Boolean(d && published(d)))
    if (!shown.length) return // never on the website (drafts only)
    if (collection === 'pages' && (operation === 'delete' || PAGE_KEYS.some((k) => JSON.stringify(doc[k]) !== JSON.stringify(previous?.[k]))))
      return void whole('page title, address or status')
    try {
      const cleared = await purgeDoc(collection as ContentCollection, shown)
      payload.logger.info(`Cache: ${collection} #${String(doc.id)} cleared ${cleared.join(' ')}`)
    } catch (err) {
      payload.logger.warn(`Cache: could not work out the pages of ${collection} #${String(doc.id)} (${(err as Error).message})`)
      whole('fallback')
    }
    return
  }
  if (collection === 'media' && operation === 'create') return
  whole(operation)
}

const afterChange: CollectionAfterChangeHook = async ({ collection, doc, previousDoc, operation, req }) => {
  if (isDraftSave(req)) return doc
  if (operation === 'update' && !changed(doc, previousDoc)) return doc
  await afterSave(req.payload, collection.slug, doc as Doc, operation === 'update' ? (previousDoc as Doc) : undefined, operation)
  return doc
}

const afterDelete: CollectionAfterDeleteHook = async ({ collection, doc, req }) => {
  await afterSave(req.payload, collection.slug, doc as Doc, doc as Doc, 'delete')
  return doc
}

const globalAfterChange: GlobalAfterChangeHook = ({ doc, global, previousDoc, req }) => {
  if (!isDraftSave(req) && changed(doc, previousDoc)) {
    purgeWholeSite()
    // Redirects that point at a page / post store the page, not its URL: new permalinks give them
    // new targets, so the proxy's rule set (/next/redirect-rules) is rebuilt now, not in 5 minutes.
    if (global.slug === PERMALINKS_SLUG) purgeRedirects()
  }
  return doc
}

/** Kept for callers outside the hooks (import tools): clears the whole website. */
export const clearSiteCache = () => {
  purgeWholeSite()
}

/** Added last in payload.config.ts plugins, so collections added by other plugins are covered too. */
export const siteCachePlugin: Plugin = (config: Config): Config => ({
  ...config,
  collections: (config.collections ?? []).map((c) =>
    NOT_ON_SITE.has(c.slug)
      ? c
      : {
          ...c,
          hooks: {
            ...c.hooks,
            afterChange: [...(c.hooks?.afterChange ?? []), afterChange],
            afterDelete: [...(c.hooks?.afterDelete ?? []), afterDelete],
          },
        },
  ),
  globals: (config.globals ?? []).map((g) => ({
    ...g,
    hooks: { ...g.hooks, afterChange: [...(g.hooks?.afterChange ?? []), globalAfterChange] },
  })),
})
