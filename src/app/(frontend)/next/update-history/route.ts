import config from '@payload-config'
import { getPayload, type CollectionSlug } from 'payload'

import { HISTORY_DAYS } from '@/lib/admin/editHistory'
import { contentCollections } from '@/lib/site/routes'

type Entry = { at: string; by: string | null; status: 'published' | 'draft'; autosave: boolean; latest: boolean }

/**
 * GET /next/update-history?collection=posts&id=5
 * → { days, entries: [{ at, by, status, autosave, latest }], last }
 * Who saved this document in the last few days, newest first (the "Latest Update" popup,
 * src/components/admin/UpdateHistory). `last` is the newest save, even when it is older than that.
 * Logged-in users only, read with their own access.
 */
export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const collection = params.get('collection') ?? ''
  const id = params.get('id')
  if (!id || !(contentCollections as string[]).includes(collection)) return Response.json({ error: 'Bad request' }, { status: 400 })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 3600_000).toISOString()
  const find = (recentOnly: boolean, limit: number) =>
    payload.findVersions({
      collection: collection as CollectionSlug,
      where: { and: [{ parent: { equals: id } }, ...(recentOnly ? [{ updatedAt: { greater_than_equal: since } }] : [])] },
      sort: '-updatedAt',
      limit,
      depth: 0,
      select: { version: { editedBy: true, _status: true }, updatedAt: true, autosave: true, latest: true } as never,
      overrideAccess: false,
      user,
    })

  const toEntry = (v: Record<string, unknown>): Entry => {
    const version = (v.version ?? {}) as { editedBy?: string | null; _status?: string }
    return {
      at: String(v.updatedAt),
      by: version.editedBy ?? null,
      status: version._status === 'published' ? 'published' : 'draft',
      autosave: Boolean(v.autosave),
      latest: Boolean(v.latest),
    }
  }

  const [recent, newest] = await Promise.all([find(true, 100), find(false, 1)])
  return Response.json(
    {
      days: HISTORY_DAYS,
      entries: recent.docs.map((v) => toEntry(v as never)),
      last: newest.docs[0] ? toEntry(newest.docs[0] as never) : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
