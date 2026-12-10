import { findPodcastFeed, podcastEpisodes, podcastSettings } from '@/lib/podcast/server'

/**
 * GET /next/podcast-feed/<id>/: a podcast feed's settings and episodes as JSON, for the "Podcast
 * Episodes" block's preview in the editor. Public, like the episodes on the site.
 */
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const doc = await findPodcastFeed(Number((await params).id))
  if (!doc) return Response.json({ error: 'This podcast feed no longer exists.' }, { status: 404 })
  const { episodes, error, show } = await podcastEpisodes(doc)
  return Response.json({ name: doc.name, settings: podcastSettings(doc), episodes, showTitle: show?.title ?? null, error: error ?? null }, { headers: { 'Cache-Control': 'no-store' } })
}
