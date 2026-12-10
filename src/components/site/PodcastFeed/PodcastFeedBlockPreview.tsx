'use client'

import React, { useEffect, useState } from 'react'

import { type PodcastFeedProps, PodcastFeed } from './PodcastFeed'

/**
 * "Podcast Episodes" block in the editor: the chosen feed as it shows on the website (read through
 * /next/podcast-feed/<id>/). On the website the block is drawn on the server (PodcastFeedServer).
 */
export function PodcastFeedBlockPreview({ feed }: { feed?: unknown }) {
  const id = feed && typeof feed === 'object' ? (feed as { id?: number }).id : (feed as number | undefined)
  const [data, setData] = useState<PodcastFeedProps | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let alive = true
    setData(null)
    setFailed(null)
    fetch(`/next/podcast-feed/${id}/`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}))
        if (!alive) return
        if (!r.ok) setFailed(body.error ?? 'Could not load the podcast.')
        else setData(body)
      })
      .catch(() => alive && setFailed('Could not load the podcast.'))
    return () => {
      alive = false
    }
  }, [id])

  if (!id) return <p className="kb-widget-empty">Choose a podcast with “Edit” (podcasts are set up in Tools → Podcast Episodes).</p>
  if (failed) return <div className="kb-pcf__error">Podcast: {failed}</div>
  if (!data) return <p className="kb-widget-empty">Loading the podcast episodes…</p>
  return <PodcastFeed episodes={data.episodes} error={data.error} settings={data.settings} showTitle={data.showTitle} />
}
