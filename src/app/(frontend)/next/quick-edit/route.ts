import config from '@payload-config'
import { getPayload } from 'payload'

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

/**
 * Saves the list screen's Quick Edit (WordPress's inline edit): title, slug, date and status.
 *   Published  - live now (a date in the future makes it Scheduled, as in WordPress)
 *   Draft      - not on the website
 *   Scheduled  - stays a draft and is published automatically at the date
 * Runs as the logged-in user, so their own permissions apply.
 */
export async function POST(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Log in to the CMS first.' }, { status: 401 })

  let body: { collection?: string; id?: string; ids?: string[]; title?: string; slug?: string; status?: string; date?: string }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Bad request.' }, { status: 400 })
  }
  const collection = body.collection as ContentCollection
  if (!contentCollections.includes(collection)) return Response.json({ error: 'Unknown item.' }, { status: 400 })

  // Bulk actions "Publish" / "Move to Draft": status only, and any schedule is dropped.
  if (Array.isArray(body.ids)) {
    if (body.status !== 'published' && body.status !== 'draft') return Response.json({ error: 'Unknown status.' }, { status: 400 })
    const failed: string[] = []
    for (const id of body.ids.slice(0, 999)) {
      try {
        await payload.update({ collection, id, data: { _status: body.status } as never, user, overrideAccess: false, depth: 0 })
        await cancelScheduledPublish(payload, collection, id)
      } catch (e) {
        failed.push(e instanceof Error ? e.message : String(id))
      }
    }
    if (failed.length) return Response.json({ error: failed.join(' ') }, { status: 400 })
    return Response.json({ ok: true })
  }
  if (!body.id) return Response.json({ error: 'Unknown item.' }, { status: 400 })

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

  try {
    await payload.update({ collection, id: body.id, data: data as never, user, overrideAccess: false, depth: 0 })
    if (status === 'scheduled') await schedulePublish(payload, collection, body.id, date!, { id: user.id, collection: user.collection })
    else await cancelScheduledPublish(payload, collection, body.id)
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Saving failed.' }, { status: 400 })
  }

  const when = date?.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })
  return Response.json({
    ok: true,
    message: status === 'scheduled' ? `Scheduled for ${when} UTC.` : status === 'published' ? 'Published.' : 'Saved as draft (not on the website).',
  })
}
