import React from 'react'

import { findPodcastFeed, parsePodcastShortcode, podcastEpisodes, podcastSettings } from '@/lib/podcast/server'

import { PodcastFeed } from './PodcastFeed'

/**
 * A podcast on the website: the "Podcast Episodes" block (feed = its relationship value) or the
 * shortcode [podcast-feed id=1]. Episodes are read on the server. Visitors see nothing when the
 * feed is missing or has no episodes.
 */
export async function PodcastFeedServer({ feed, shortcode }: { feed?: unknown; shortcode?: string | null }) {
  const id = shortcode ? parsePodcastShortcode(shortcode) : feed && typeof feed === 'object' ? Number((feed as { id: number }).id) : feed ? Number(feed) : null
  if (!id) return null
  const doc = await findPodcastFeed(id)
  if (!doc) return null
  const { episodes, show } = await podcastEpisodes(doc)
  if (!episodes.length) return null
  return <PodcastFeed episodes={episodes} settings={podcastSettings(doc)} showTitle={show?.title} />
}
