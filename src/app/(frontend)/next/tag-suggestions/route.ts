import config from '@payload-config'
import { getPayload } from 'payload'

/**
 * GET /next/tag-suggestions → { tags: [{ id, name, count }] }: the tags most used by posts (most
 * first), for "Choose from the most used tags" under a post's Tags field (WordPress's tag box).
 * Logged-in users only. Counted again at most once a minute.
 */
const LIMIT = 30
let cached: { at: number; tags: { id: number; name: string; count: number }[] } | null = null

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  if (!cached || Date.now() - cached.at > 60_000) {
    const { docs } = await payload.find({ collection: 'posts', limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { tags: true } })
    const counts = new Map<number, number>()
    for (const p of docs as unknown as { tags?: (number | { id: number })[] | null }[]) {
      for (const t of p.tags ?? []) {
        const id = typeof t === 'number' ? t : t.id
        counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    }
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, LIMIT)
    const { docs: tags } = top.length
      ? await payload.find({ collection: 'tags', where: { id: { in: top.map(([id]) => id) } }, limit: LIMIT, depth: 0, overrideAccess: true })
      : { docs: [] }
    const names = new Map((tags as unknown as { id: number; name: string }[]).map((t) => [t.id, t.name]))
    cached = { at: Date.now(), tags: top.filter(([id]) => names.has(id)).map(([id, count]) => ({ id, name: names.get(id)!, count })) }
  }
  return Response.json({ tags: cached.tags }, { headers: { 'Cache-Control': 'no-store' } })
}
