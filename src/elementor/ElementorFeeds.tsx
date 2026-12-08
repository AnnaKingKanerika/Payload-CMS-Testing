'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { type FeedSettings, type FeedVideoData, YouTubeFeed } from '@/components/site/YouTubeFeed/YouTubeFeed'

export type ElementorFeedData = {
  /** The WordPress feed number in the page's [youtube-feed feed=N]. */
  wp: number
  settings: FeedSettings
  videos: FeedVideoData[]
  channel: { title: string; url: string; subscribers?: number | null } | null
}

/**
 * YouTube feeds in a page migrated from Elementor: Smash Balloon's [youtube-feed feed=N] is drawn
 * by Tools → YouTube Playlists (videos read on the server, src/elementor/ElementorContent.tsx) into
 * the place the shortcode had (<div data-kc-ytfeed="N">, see youtubeFeedPlaceholders).
 */
export function ElementorFeeds({ feeds }: { feeds: ElementorFeedData[] }) {
  const [targets, setTargets] = useState<{ el: Element; feed: ElementorFeedData }[]>([])
  useEffect(() => {
    const found: { el: Element; feed: ElementorFeedData }[] = []
    document.querySelectorAll('[data-kc-ytfeed]').forEach((el) => {
      const feed = feeds.find((f) => String(f.wp) === el.getAttribute('data-kc-ytfeed'))
      if (feed) found.push({ el, feed })
    })
    setTargets(found)
  }, [feeds])
  return (
    <>
      {targets.map(({ el, feed }, i) =>
        createPortal(<YouTubeFeed channel={feed.channel} settings={feed.settings} videos={feed.videos} />, el, `ytfeed-${feed.wp}-${i}`),
      )}
    </>
  )
}
