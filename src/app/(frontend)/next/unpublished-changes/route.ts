import config from '@payload-config'
import { getPayload, type CollectionSlug, type Payload, type TypedUser } from 'payload'

import { contentCollections } from '@/lib/site/routes'

/**
 * Unpublished changes of a live page / post (autosave keeps edits as a draft; the website keeps
 * showing the published version until Publish).
 *   GET  /next/unpublished-changes?collection=posts&id=5 → { changed, draftVersionId }
 *        changed: the document is published and its newest version is a draft with other content.
 *   POST /next/unpublished-changes { collection, id }     → { ok }
 *        "Discard changes": restores the published version, so the draft edits are dropped and the
 *        editor shows the live content again. The draft stays in the Versions tab (for a week).
 * Logged-in users only, with their own access (restoring needs update + publish rights).
 */

type Checked = { error: Response } | { payload: Payload; user: TypedUser }

const check = async (request: Request, collection: string, id: string | null): Promise<Checked> => {
  if (!id || !(contentCollections as string[]).includes(collection)) return { error: Response.json({ error: 'Bad request' }, { status: 400 }) }
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return { error: Response.json({ error: 'Unauthorized' }, { status: 401 }) }
  return { payload, user: user as TypedUser }
}

const newest = (payload: Payload, user: TypedUser, collection: string, id: string, publishedOnly: boolean) =>
  payload
    .findVersions({
      collection: collection as CollectionSlug,
      where: { and: [{ parent: { equals: id } }, ...(publishedOnly ? [{ 'version._status': { equals: 'published' } }] : [])] },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      overrideAccess: false,
      user,
    })
    .then((r) => r.docs[0] as unknown as { id: number | string; version?: Record<string, unknown> } | undefined)

/** The fields an editor changes: everything except timestamps and bookkeeping. */
const content = (v: Record<string, unknown> | undefined) => {
  if (!v) return ''
  const { updatedAt: _u, createdAt: _c, _status: _s, editedBy: _e, editedById: _ei, id: _i, ...rest } = v
  return JSON.stringify(rest)
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const collection = params.get('collection') ?? ''
  const id = params.get('id')
  const c = await check(request, collection, id)
  if ('error' in c) return c.error
  const [latest, published] = await Promise.all([newest(c.payload, c.user, collection, id!, false), newest(c.payload, c.user, collection, id!, true)])
  // A draft saved with the same content as the live version (e.g. autosave without edits) is no change.
  const changed = Boolean(published && latest && latest.version?._status === 'draft' && content(latest.version) !== content(published.version))
  return Response.json({ changed, draftVersionId: changed ? latest!.id : null }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { collection?: string; id?: string | number }
  const collection = body.collection ?? ''
  const id = body.id == null ? null : String(body.id)
  const c = await check(request, collection, id)
  if ('error' in c) return c.error
  const published = await newest(c.payload, c.user, collection, id!, true)
  if (!published) return Response.json({ error: 'This has never been published, so there is nothing to go back to.' }, { status: 400 })
  try {
    await c.payload.restoreVersion({ collection: collection as CollectionSlug, id: String(published.id), depth: 0, overrideAccess: false, user: c.user })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Discarding failed.'
    return Response.json({ error: /forbidden|not allowed/i.test(message) ? 'You are not allowed to publish this, so you cannot discard its changes.' : message }, { status: 403 })
  }
  return Response.json({ ok: true })
}
