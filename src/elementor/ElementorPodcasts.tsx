'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { type PodcastEpisodeData, type PodcastFeedSettings, PodcastFeed } from '@/components/site/PodcastFeed/PodcastFeed'

export type ElementorPodcastData = { id: number; settings: PodcastFeedSettings; episodes: PodcastEpisodeData[]; showTitle?: string | null }

/**
 * Podcasts in a page migrated from Elementor: [podcast-feed id=N] in an "HTML" widget is drawn by
 * Tools → Podcast Episodes (episodes read on the server, src/elementor/ElementorContent.tsx) into
 * the place the shortcode had (<div data-kc-podcast="N">).
 */
export function ElementorPodcasts({ podcasts }: { podcasts: ElementorPodcastData[] }) {
  const [targets, setTargets] = useState<{ el: Element; podcast: ElementorPodcastData }[]>([])
  useEffect(() => {
    const found: { el: Element; podcast: ElementorPodcastData }[] = []
    document.querySelectorAll('[data-kc-podcast]').forEach((el) => {
      const podcast = podcasts.find((p) => String(p.id) === el.getAttribute('data-kc-podcast'))
      if (podcast) found.push({ el, podcast })
    })
    setTargets(found)
  }, [podcasts])
  return <>{targets.map(({ el, podcast }, i) => createPortal(<PodcastFeed episodes={podcast.episodes} settings={podcast.settings} showTitle={podcast.showTitle} />, el, `podcast-${podcast.id}-${i}`))}</>
}
