/**
 * A YouTube feed by its CMS ID or its WordPress feed number, with its videos (cached, see feed.ts).
 * Used by the website (block, shortcode), the editor preview route and the live preview page.
 */
import type { FeedSettings } from '@/components/site/YouTubeFeed/YouTubeFeed'
import { getPayloadClient } from '@/lib/site/data'

import { type FeedResult, getFeedVideos } from './feed'

export type FeedDoc = FeedSettings & {
  id: number
  name?: string
  sourceType?: 'playlist' | 'channel' | null
  sourceId?: string | null
  maxVideos?: number | null
  cacheHours?: number | null
  sort?: 'newest' | 'playlist' | null
}

/** [youtube-feed id=3] (this CMS) or [youtube-feed feed=22] (WordPress's Smash Balloon number). */
export const YOUTUBE_SHORTCODE = /^\s*\[youtube-feed\s+(id|feed)\s*=\s*["']?(\d+)["']?\s*\]\s*$/i

export function parseFeedShortcode(text: string | null | undefined): { by: 'id' | 'wp'; value: number } | null {
  const m = (text ?? '').match(YOUTUBE_SHORTCODE)
  return m ? { by: m[1].toLowerCase() === 'feed' ? 'wp' : 'id', value: Number(m[2]) } : null
}

export async function findFeed(ref: { by: 'id' | 'wp'; value: number }): Promise<FeedDoc | null> {
  const payload = await getPayloadClient()
  if (ref.by === 'id') {
    return (await payload.findByID({ collection: 'youtube-feeds', id: ref.value, depth: 0, overrideAccess: true }).catch(() => null)) as FeedDoc | null
  }
  const { docs } = await payload.find({ collection: 'youtube-feeds', where: { wpFeedId: { equals: ref.value } }, limit: 1, depth: 0, overrideAccess: true })
  return (docs[0] as FeedDoc | undefined) ?? null
}

export async function feedVideos(doc: FeedDoc): Promise<FeedResult> {
  if (!doc.sourceType || !doc.sourceId) return { videos: [], source: 'rss', error: 'The feed has no playlist or channel yet.' }
  return getFeedVideos({
    feedId: doc.id,
    source: { type: doc.sourceType, id: doc.sourceId },
    maxVideos: doc.maxVideos ?? 50,
    cacheHours: doc.cacheHours ?? 6,
    sort: doc.sort ?? 'playlist',
  })
}

/** The settings the website needs (no source details). */
export function feedSettings(doc: FeedDoc): FeedSettings {
  const {
    id, layout, columns, columnsTablet, columnsMobile, gap, radius, accentColor, perPage, loadMore, loadMoreText, playMode,
    showTitle, showDate, showDescription, showPlayIcon, descriptionLength, heading, showChannel, subscribeButton, subscribeText, channelUrl,
  } = doc
  return {
    id, layout, columns, columnsTablet, columnsMobile, gap, radius, accentColor, perPage, loadMore, loadMoreText, playMode,
    showTitle, showDate, showDescription, showPlayIcon, descriptionLength, heading, showChannel, subscribeButton, subscribeText, channelUrl,
  }
}
