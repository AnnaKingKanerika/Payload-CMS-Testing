import config from '@payload-config'
import { getPayload, type CollectionSlug } from 'payload'

import { getLinker } from '@/lib/site/data'
import { contentCollections, docPath } from '@/lib/site/routes'

/**
 * GET /next/public-url?collection=posts&id=5 → { path: "/blogs/post-name/" | null }
 * The public URL of a document's published version, built like the website builds it (permalink
 * settings, categories, parent pages). null while it has never been published. Used by the
 * "add a redirect?" prompt (src/components/admin/RedirectPrompt). Logged-in users only.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const collection = params.get('collection') ?? ''
  const id = params.get('id')
  if (!id || !(contentCollections as string[]).includes(collection)) return Response.json({ error: 'Bad request' }, { status: 400 })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // The published version (not the draft being edited), read with the user's own access.
  const doc = await payload
    .findByID({ collection: collection as CollectionSlug, id, depth: 1, draft: false, overrideAccess: false, user })
    .catch(() => null)
  const published = doc && (doc as { _status?: string })._status === 'published'
  const path = published ? docPath(await getLinker(), collection, doc as never) : null
  return Response.json({ path }, { headers: { 'Cache-Control': 'no-store' } })
}
