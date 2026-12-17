import config from '@payload-config'
import { getPayload, type CollectionSlug, type Payload, type SelectType } from 'payload'

import { cancelScheduledPublish, scheduledPublishes, schedulePublish } from '@/lib/admin/schedule'
import { contentCollections, type ContentCollection } from '@/lib/site/routes'

/** The editor's Publish box asks when a document is scheduled: ?collection=posts&id=12 -> { scheduledAt }. */
export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Log in to the CMS first.' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const collection = params.get('collection') as ContentCollection
  const id = params.get('id')
  if (!contentCollections.includes(collection) || !id) return Response.json({ error: 'Unknown item.' }, { status: 400 })
  const map = await scheduledPublishes(payload, collection, [id])
  return Response.json({ scheduledAt: map.get(String(id)) ?? null })
}

/** Bulk actions change this many items at a time. */
const CHUNK = 10
const MAX_BULK = 999

type Body = {
  collection?: string
  id?: string
  ids?: string[]
  title?: string
  slug?: string
  status?: string
  date?: string
  /** User id ('' or null: no author). Editors and administrators only. */
  author?: string | null
  /** Category ids. */
  categories?: string[]
  /** Tag names, separated by commas, as in WordPress's Quick Edit. */
  tags?: string
  /** Parent page id ('' or null: no parent). Pages only. */
  parent?: string | null
}

const isId = (v: unknown): v is string | number => (typeof v === 'string' || typeof v === 'number') && /^\d+$/.test(String(v))
const errorText = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback)

/**
 * Saves the list screen's Quick Edit (WordPress's inline edit): title, slug, date, status, and where
 * the collection has them author, categories, tags and parent page.
 *   Published  - live now (a date in the future makes it Scheduled, as in WordPress)
 *   Draft      - not on the website
 *   Scheduled  - stays a draft and is published automatically at the date
 * Runs as the logged-in user, so their own permissions apply.
 */
export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Log in to the CMS first.' }, { status: 401 })

  let body: Body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Bad request.' }, { status: 400 })
  }
  const collection = body.collection as ContentCollection
  if (!contentCollections.includes(collection)) return Response.json({ error: 'Unknown item.' }, { status: 400 })

  // Bulk actions "Publish" / "Move to Draft": status only, and any schedule is dropped.
  if (Array.isArray(body.ids)) return bulkStatus(payload, collection, body.ids, body.status, user)
  if (!body.id || !isId(body.id)) return Response.json({ error: 'Unknown item.' }, { status: 400 })

  const date = body.date ? new Date(body.date) : null
  if (date && Number.isNaN(date.getTime())) return Response.json({ error: 'The date is not valid.' }, { status: 400 })
  let status = body.status
  if (status === 'published' && date && date.getTime() > Date.now() + 60_000) status = 'scheduled'
  if (status === 'scheduled' && (!date || date.getTime() <= Date.now())) {
    return Response.json({ error: 'Pick a date and time in the future to schedule.' }, { status: 400 })
  }
  if (status !== 'published' && status !== 'draft' && status !== 'scheduled') return Response.json({ error: 'Unknown status.' }, { status: 400 })

  const data: Record<string, unknown> = { _status: status === 'published' ? 'published' : 'draft' }
  if (typeof body.title === 'string' && body.title.trim()) data.title = body.title.trim()
  if (typeof body.slug === 'string' && body.slug.trim()) data.slug = body.slug.trim()
  if (date) data.publishedAt = date.toISOString()

  // Extra fields: only those this collection has, checked before saving.
  const fields = new Set(payload.collections[collection].config.flattenedFields.map((f) => f.name))
  const role = (user as { role?: string }).role
  const problem = await extraFields(payload, collection, body, fields, role, data)
  if (problem) return Response.json({ error: problem }, { status: 400 })

  try {
    await payload.update({ collection, id: body.id, data: data as never, user, overrideAccess: false, depth: 0 })
    if (status === 'scheduled') await schedulePublish(payload, collection, body.id, date!, { id: user.id, collection: user.collection })
    else await cancelScheduledPublish(payload, collection, body.id)
  } catch (e) {
    return Response.json({ error: errorText(e, 'Saving failed.') }, { status: 400 })
  }

  // The list shows the scheduled time in the user's own time zone (the server's is UTC).
  return Response.json({
    ok: true,
    scheduledAt: status === 'scheduled' ? date!.toISOString() : null,
    message: status === 'scheduled' ? 'Scheduled.' : status === 'published' ? 'Published.' : 'Saved as draft (not on the website).',
  })
}

/** Validates author / categories / tags / parent and adds them to `data`. Returns a problem to show, if any. */
async function extraFields(
  payload: Payload,
  collection: ContentCollection,
  body: Body,
  fields: Set<string>,
  role: string | undefined,
  data: Record<string, unknown>,
): Promise<string | null> {
  if (body.author !== undefined && fields.has('author')) {
    if (role !== 'administrator' && role !== 'editor') return 'Only editors and administrators can change the author.'
    if (body.author === null || body.author === '') data.author = null
    else {
      if (!isId(body.author)) return 'Unknown author.'
      const found = await payload.count({ collection: 'users', where: { id: { equals: body.author } }, overrideAccess: true })
      if (!found.totalDocs) return 'That author does not exist.'
      data.author = Number(body.author)
    }
  }

  if (body.categories !== undefined && fields.has('categories')) {
    if (!Array.isArray(body.categories) || !body.categories.every(isId)) return 'Unknown category.'
    const ids = [...new Set(body.categories.map(String))]
    if (ids.length) {
      const found = await payload.count({ collection: 'categories', where: { id: { in: ids } }, overrideAccess: true })
      if (found.totalDocs !== ids.length) return 'One of the categories no longer exists.'
    }
    data.categories = ids.map(Number)
  }

  if (body.tags !== undefined && fields.has('tags')) {
    if (typeof body.tags !== 'string') return 'Tags: separate them with commas.'
    const names = [...new Set(body.tags.split(',').map((t) => t.trim()).filter(Boolean))]
    if (names.length) {
      const { docs } = await payload.find({
        collection: 'tags',
        where: { name: { in: names } },
        depth: 0,
        limit: 0,
        pagination: false,
        select: { name: true },
        overrideAccess: true,
      })
      const byName = new Map(docs.map((d) => [String((d as { name?: string }).name).toLowerCase(), d.id]))
      // New names become new tags, as in WordPress. The database match above is case-sensitive,
      // so first look for the same name in other capitals ("AI" typed as "ai") before creating one.
      for (const name of names.filter((n) => !byName.has(n.toLowerCase()))) {
        const same = await payload.find({
          collection: 'tags',
          where: { name: { like: name } },
          depth: 0,
          limit: 20,
          select: { name: true },
          overrideAccess: true,
        })
        const hit = same.docs.find((d) => String((d as { name?: string }).name).toLowerCase() === name.toLowerCase())
        const tag = hit ?? (await payload.create({ collection: 'tags', data: { name } as never, depth: 0, overrideAccess: true }))
        byName.set(name.toLowerCase(), tag.id)
      }
      data.tags = names.map((n) => byName.get(n.toLowerCase()))
    } else data.tags = []
  }

  if (body.parent !== undefined && collection === 'pages' && fields.has('parent')) {
    if (body.parent === null || body.parent === '') data.parent = null
    else {
      if (!isId(body.parent)) return 'Unknown parent page.'
      if (String(body.parent) === String(body.id)) return 'A page cannot be its own parent.'
      // The new parent must not sit under this page (that would make a loop).
      let current: string | null = String(body.parent)
      const seen = new Set<string>()
      while (current && !seen.has(current)) {
        seen.add(current)
        const page = (await payload
          .findByID({ collection: 'pages', id: current, depth: 0, select: { parent: true } as SelectType, overrideAccess: true, disableErrors: true })
          .catch(() => null)) as { parent?: unknown } | null
        if (!page) return current === String(body.parent) ? 'That parent page does not exist.' : null
        const p: unknown = page.parent
        current = p === null || p === undefined ? null : String(typeof p === 'object' ? (p as { id: unknown }).id : p)
        if (current === String(body.id)) return 'That page sits under this one: pick another parent.'
      }
      data.parent = Number(body.parent)
    }
  }
  return null
}

/**
 * Bulk Publish / Move to Draft, a few items at a time. Items that fail (no permission, a required
 * field missing...) are reported by title; the others are still changed.
 */
async function bulkStatus(
  payload: Payload,
  collection: ContentCollection,
  rawIds: unknown[],
  status: string | undefined,
  user: NonNullable<Awaited<ReturnType<Payload['auth']>>['user']>,
): Promise<Response> {
  if (status !== 'published' && status !== 'draft') return Response.json({ error: 'Unknown status.' }, { status: 400 })
  const ids = [...new Set(rawIds.filter(isId).map(String))].slice(0, MAX_BULK)
  if (!ids.length) return Response.json({ error: 'Nothing selected.' }, { status: 400 })

  // Titles, for the list of failures.
  const titles = new Map<string, string>()
  const found = await payload
    .find({ collection: collection as CollectionSlug, where: { id: { in: ids } }, depth: 0, limit: 0, pagination: false, select: { title: true } as SelectType, overrideAccess: true })
    .catch(() => null)
  for (const d of (found?.docs ?? []) as { id: number | string; title?: string | null }[]) titles.set(String(d.id), d.title || '(no title)')

  const updated: string[] = []
  const failed: { id: string; title: string; error: string }[] = []
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK)
    const results = await Promise.allSettled(
      chunk.map(async (id) => {
        await payload.update({ collection, id, data: { _status: status } as never, user, overrideAccess: false, depth: 0 })
        await cancelScheduledPublish(payload, collection, id)
      }),
    )
    results.forEach((r, j) => {
      const id = chunk[j]
      if (r.status === 'fulfilled') updated.push(id)
      else failed.push({ id, title: titles.get(id) ?? `#${id}`, error: errorText(r.reason, 'Failed.') })
    })
  }

  const verb = status === 'published' ? 'published' : 'moved to draft'
  const message = `${updated.length} of ${ids.length} ${verb}.`
  if (!updated.length) return Response.json({ ok: false, updated, failed, error: `None ${verb}.` }, { status: 400 })
  return Response.json({ ok: failed.length === 0, updated, failed, message })
}
