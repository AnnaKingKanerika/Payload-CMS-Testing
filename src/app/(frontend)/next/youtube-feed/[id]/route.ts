import { feedSettings, feedVideos, findFeed } from '@/lib/youtube/server'

/**
 * GET /next/youtube-feed/<id>/ (or ?wp=1 for a WordPress feed number): a feed's settings and videos
 * as JSON, for the "YouTube Feed" block's preview in the editor. Public, like the feed on the site.
 */
export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params
  const value = Number(id)
  if (!Number.isInteger(value) || value < 1) return Response.json({ error: 'Unknown feed.' }, { status: 404 })
  const wp = new URL(req.url).searchParams.get('wp') === '1'
  const doc = await findFeed({ by: wp ? 'wp' : 'id', value })
  if (!doc) return Response.json({ error: 'This YouTube feed no longer exists.' }, { status: 404 })
  const { videos, channel, error, source } = await feedVideos(doc)
  return Response.json(
    { name: doc.name, settings: feedSettings(doc), videos, channel: channel ?? null, error: error ?? null, source },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
