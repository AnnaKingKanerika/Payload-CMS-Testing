import type { CollectionAfterChangeHook, Payload, Where } from 'payload'

/**
 * WordPress's "Scheduled" status, built on Payload's scheduled publishing: a scheduled document
 * stays a draft and a "schedulePublish" job publishes it at its date (the job queue runs every
 * minute, see `jobs` in payload.config.ts). These helpers read, add and cancel those jobs.
 */

const TASK = 'schedulePublish'

const pendingWhere = (collection: string, ids?: (string | number)[]): Where => ({
  and: [
    { taskSlug: { equals: TASK } },
    { completedAt: { exists: false } },
    { hasError: { not_equals: true } },
    { 'input.type': { equals: 'publish' } },
    { 'input.doc.relationTo': { equals: collection } },
    ...(ids ? [{ 'input.doc.value': { in: ids.map(String) } }] : []),
  ],
})

/** Pending scheduled publishes of a collection: document id -> publish date (ISO). */
export async function scheduledPublishes(payload: Payload, collection: string, ids?: (string | number)[]): Promise<Map<string, string>> {
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: pendingWhere(collection, ids),
    depth: 0,
    limit: 0,
    pagination: false,
    sort: 'waitUntil',
    overrideAccess: true,
  })
  const map = new Map<string, string>()
  for (const job of docs as { input?: { doc?: { value?: unknown } }; waitUntil?: string | null }[]) {
    const id = String(job.input?.doc?.value ?? '')
    if (id && job.waitUntil && !map.has(id)) map.set(id, job.waitUntil)
  }
  return map
}

/** Cancels the pending scheduled publishes of one document (futureOnly: leave a job that is due now). */
export async function cancelScheduledPublish(payload: Payload, collection: string, id: string | number, futureOnly = false) {
  const where = pendingWhere(collection, [id])
  if (futureOnly) where.and!.push({ waitUntil: { greater_than: new Date().toISOString() } })
  await payload.delete({ collection: 'payload-jobs', where, overrideAccess: true })
}

/**
 * Collection hook: a document published by hand (Publish button, bulk action) no longer needs its
 * schedule, as in WordPress. The job that is publishing it right now is due, so it is left alone.
 */
export const dropScheduleOnPublish: CollectionAfterChangeHook = async ({ collection, doc, operation, previousDoc, req }) => {
  if (operation === 'update' && doc?._status === 'published' && previousDoc?._status !== 'published') {
    await cancelScheduledPublish(req.payload, collection.slug, doc.id, true)
  }
  return doc
}

/** Publishes the document at `date`, as the given user (replacing an earlier schedule). */
export async function schedulePublish(payload: Payload, collection: string, id: string | number, date: Date, user: { id: number | string; collection: string }) {
  await cancelScheduledPublish(payload, collection, id)
  await payload.jobs.queue({
    task: TASK as never,
    input: {
      type: 'publish',
      doc: { relationTo: collection, value: String(id) },
      user: { relationTo: user.collection, value: user.id },
    } as never,
    waitUntil: date,
  })
}
