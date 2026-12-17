import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionSlug, PayloadRequest, Where } from 'payload'

/**
 * Automatic 301 when a published URL changes outside the edit screen (Yoast / WordPress style).
 *
 * The edit screen already asks the editor (src/components/admin/RedirectPrompt), so REST saves are
 * left to that prompt. This covers the saves that have no prompt:
 *   - Quick Edit in the list and the scheduled-publish job (Local API, run as a logged-in user);
 *   - child pages whose address moved with their parent (src/hooks/pageTree.ts calls ensureRedirect).
 * Import scripts (Local API without a user) are left alone.
 *
 * Like the prompt, the redirect points at the document itself (not a typed URL), so it follows
 * later URL changes, and custom redirects to the old URL are moved to the new one (no chains).
 */

type RedirectDoc = {
  id: number | string
  from?: string | null
  isPattern?: boolean | null
  to?: { type?: string | null; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | null
}

const bare = (path: string) => (path.length > 1 ? path.replace(/\/$/, '') : path)

const refId = (ref: RedirectDoc['to']) => {
  const v = ref?.reference?.value
  return v && typeof v === 'object' ? (v as { id?: unknown }).id : v
}

/**
 * Adds "from -> this document" (301) unless a redirect from that address already exists.
 * Runs with the given req (same transaction) and overrideAccess: authors cannot edit Redirects,
 * but the redirect for their own URL change is still wanted.
 */
export async function ensureRedirect(
  req: PayloadRequest,
  args: { from: string; to: string; collection: string; id: number | string },
): Promise<boolean> {
  const { from, to, collection, id } = args
  if (!from || !to || from === to || from === '/') return false
  const { payload } = req
  try {
    const existing = await payload.find({
      collection: 'redirects' as CollectionSlug,
      where: { from: { in: [from, bare(from)] } } as Where,
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
    })
    if (!existing.docs.length) {
      await payload.create({
        collection: 'redirects' as CollectionSlug,
        data: {
          from,
          to: { type: 'reference', reference: { relationTo: collection, value: Number(id) } },
          type: '301',
          isPattern: false,
          note: `Added automatically when the URL changed to ${to} (${new Date().toISOString().slice(0, 10)})`,
        } as never,
        depth: 0,
        overrideAccess: true,
        req,
      })
    }

    // Custom redirects typed to the old URL now go straight to the new one (no chain).
    const pointing = await payload.find({
      collection: 'redirects' as CollectionSlug,
      where: { or: [{ 'to.url': { equals: from } }, { 'to.url': { equals: bare(from) } }] } as Where,
      depth: 0,
      limit: 200,
      overrideAccess: true,
      req,
    })
    for (const r of pointing.docs as unknown as RedirectDoc[]) {
      if (r.to?.type !== 'custom' || r.isPattern) continue
      await payload.update({
        collection: 'redirects' as CollectionSlug,
        id: r.id,
        data: { to: { type: 'custom', url: to } } as never,
        depth: 0,
        overrideAccess: true,
        req,
      })
    }

    // An old redirect from the NEW address back to this document would hide it (redirects win over
    // pages) and loop: e.g. the slug was changed and then changed back.
    const loops = await payload.find({
      collection: 'redirects' as CollectionSlug,
      where: { from: { in: [to, bare(to)] } } as Where,
      depth: 0,
      limit: 20,
      overrideAccess: true,
      req,
    })
    for (const r of loops.docs as unknown as RedirectDoc[]) {
      if (r.isPattern || r.to?.type !== 'reference') continue
      if (r.to.reference?.relationTo === collection && String(refId(r.to)) === String(id)) {
        await payload.delete({ collection: 'redirects' as CollectionSlug, id: r.id, overrideAccess: true, req })
      }
    }
    return !existing.docs.length
  } catch (err) {
    payload.logger.warn({ err, msg: `Could not add the redirect ${from} -> ${to}` })
    return false
  }
}

const KEY = 'kcOldPublicUrl'

/** Local API saves by a logged-in user (Quick Edit, scheduled publish). Not REST, not scripts. */
const wanted = (req: PayloadRequest) => req.payloadAPI === 'local' && Boolean(req.user) && !req.context.kcNoAutoRedirect

/** Fields docPath needs, per collection. */
const urlSelect = (collection: string): Record<string, true> =>
  collection === 'pages'
    ? { slug: true, path: true, _status: true }
    : collection === 'posts'
      ? { slug: true, categories: true, primaryCategory: true, author: true, publishedAt: true, createdAt: true, _status: true }
      : { slug: true, _status: true }

const publicPath = async (collection: string, doc: Record<string, unknown>): Promise<string | null> => {
  // Loaded at run time: the site's data helpers import the Payload config themselves.
  const [{ getLinker }, { docPath }] = await Promise.all([import('../site/data'), import('../site/routes')])
  return docPath(await getLinker(), collection, doc as never)
}

/** beforeChange: the published URL before this save (only for saves that publish). */
export const rememberPublicUrl: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== 'update' || !originalDoc?.id || data?._status !== 'published' || !wanted(req)) return data
  try {
    // The live (main table) version, not the latest draft.
    const live = await req.payload.findByID({
      collection: collection.slug as CollectionSlug,
      id: originalDoc.id,
      depth: 0,
      draft: false,
      overrideAccess: true,
      disableErrors: true,
      select: urlSelect(collection.slug) as never,
      req,
    })
    if (live && (live as { _status?: string })._status === 'published') {
      const map = (req.context[KEY] ??= {}) as Record<string, string>
      const path = await publicPath(collection.slug, live as Record<string, unknown>)
      if (path) map[`${collection.slug}:${originalDoc.id}`] = path
    }
  } catch (err) {
    req.payload.logger.warn({ err, msg: `Could not read the published URL of ${collection.slug} #${String(originalDoc.id)}` })
  }
  return data
}

/** afterChange: a 301 from the old published URL when it changed. */
export const redirectOnUrlChange: CollectionAfterChangeHook = async ({ collection, doc, operation, req }) => {
  if (operation !== 'update' || doc?._status !== 'published') return doc
  const map = req.context[KEY] as Record<string, string> | undefined
  const key = `${collection.slug}:${doc.id}`
  const from = map?.[key]
  if (!from) return doc
  delete map![key]
  try {
    const to = await publicPath(collection.slug, doc)
    if (to && to !== from) await ensureRedirect(req, { from, to, collection: collection.slug, id: doc.id })
  } catch (err) {
    req.payload.logger.warn({ err, msg: `Could not add a redirect for ${key}` })
  }
  return doc
}
