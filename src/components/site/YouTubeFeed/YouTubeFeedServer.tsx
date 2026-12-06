import React from 'react'

import { feedSettings, feedVideos, findFeed, parseFeedShortcode } from '@/lib/youtube/server'

import { YouTubeFeed } from './YouTubeFeed'

/**
 * A YouTube feed on the website: the "YouTube Feed" block (feed = its relationship value) or a
 * shortcode ([youtube-feed id=3], WordPress's [youtube-feed feed=22]). Videos are read on the server.
 * Visitors see nothing when the feed is missing or YouTube gives no videos.
 */
export async function YouTubeFeedServer({ feed, shortcode }: { feed?: unknown; shortcode?: string | null }) {
  const ref = shortcode
    ? parseFeedShortcode(shortcode)
    : feed && typeof feed === 'object'
      ? { by: 'id' as const, value: Number((feed as { id: number }).id) }
      : feed
        ? { by: 'id' as const, value: Number(feed) }
        : null
  if (!ref || !Number.isFinite(ref.value)) return null
  const doc = await findFeed(ref)
  if (!doc) return null
  const { videos, channel } = await feedVideos(doc)
  if (!videos.length) return null
  return <YouTubeFeed channel={channel} settings={feedSettings(doc)} videos={videos} />
}
