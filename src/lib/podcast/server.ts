/**
 * A podcast feed (Tools → Podcast Episodes) by its ID, with its episodes (cached, see feed.ts).
 * Used by the website (block, shortcode, Elementor pages), the editor preview route.
 */
import type { PodcastFeedSettings } from '@/components/site/PodcastFeed/PodcastFeed'
import { getPayloadClient } from '@/lib/site/data'

import { getPodcastEpisodes, type PodcastResult } from './feed'

export type PodcastFeedDoc = PodcastFeedSettings & {
  id: number
  name?: string
  feedUrl?: string | null
  maxEpisodes?: number | null
  cacheHours?: number | null
}

/** [podcast-feed id=1] */
export const PODCAST_SHORTCODE = /^\s*\[podcast-feed\s+id\s*=\s*["']?(\d+)["']?\s*\]\s*$/i
/** The same shortcode anywhere in a piece of HTML (Elementor "HTML" widgets). */
export const PODCAST_SHORTCODE_IN_HTML = /\[podcast-feed\s+id\s*=\s*(?:&quot;|["'])?(\d+)(?:&quot;|["'])?\s*\]/gi

export function parsePodcastShortcode(text: string | null | undefined): number | null {
  const m = (text ?? '').match(PODCAST_SHORTCODE)
  return m ? Number(m[1]) : null
}

export async function findPodcastFeed(id: number): Promise<PodcastFeedDoc | null> {
  if (!Number.isInteger(id) || id < 1) return null
  const payload = await getPayloadClient()
  return (await payload.findByID({ collection: 'podcast-feeds', id, depth: 0, overrideAccess: true }).catch(() => null)) as PodcastFeedDoc | null
}

export async function podcastEpisodes(doc: PodcastFeedDoc): Promise<PodcastResult> {
  if (!doc.feedUrl) return { episodes: [], error: 'The feed has no RSS feed link yet.' }
  return getPodcastEpisodes({ feedId: doc.id, url: doc.feedUrl, maxEpisodes: doc.maxEpisodes ?? 500, cacheHours: doc.cacheHours ?? 6 })
}

/** The settings the website needs (no feed address). */
export function podcastSettings(doc: PodcastFeedDoc): PodcastFeedSettings {
  const {
    id, columns, columnsTablet, columnsMobile, gap, radius, accentColor, perPage, loadMore, loadMoreText,
    showDate, showDuration, showDescription, descriptionLength, heading, listenUrl, listenText,
  } = doc
  return {
    id, columns, columnsTablet, columnsMobile, gap, radius, accentColor, perPage, loadMore, loadMoreText,
    showDate, showDuration, showDescription, descriptionLength, heading, listenUrl, listenText,
  }
}
