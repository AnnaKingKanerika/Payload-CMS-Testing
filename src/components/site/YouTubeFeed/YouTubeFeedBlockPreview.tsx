'use client'

import React, { useEffect, useState } from 'react'

import { type YouTubeFeedProps, YouTubeFeed } from './YouTubeFeed'

/**
 * "YouTube Feed" block in the editor: the chosen feed as it shows on the website (read through
 * /next/youtube-feed/<id>/). On the website the block is drawn on the server (YouTubeFeedServer).
 */
export function YouTubeFeedBlockPreview({ feed }: { feed?: unknown }) {
  const id = feed && typeof feed === 'object' ? (feed as { id?: number }).id : (feed as number | undefined)
  const [data, setData] = useState<(YouTubeFeedProps & { name?: string }) | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let alive = true
    setData(null)
    setFailed(null)
    fetch(`/next/youtube-feed/${id}/`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}))
        if (!alive) return
        if (!r.ok) setFailed(body.error ?? 'Could not load the feed.')
        else setData(body)
      })
      .catch(() => alive && setFailed('Could not load the feed.'))
    return () => {
      alive = false
    }
  }, [id])

  if (!id) return <p className="kb-widget-empty">Choose a feed with “Edit” (feeds are set up in Tools → YouTube Playlists).</p>
  if (failed) return <div className="kb-ytf__error">YouTube feed: {failed}</div>
  if (!data) return <p className="kb-widget-empty">Loading the YouTube feed…</p>
  return <YouTubeFeed channel={data.channel} error={data.error} settings={data.settings} videos={data.videos} />
}
