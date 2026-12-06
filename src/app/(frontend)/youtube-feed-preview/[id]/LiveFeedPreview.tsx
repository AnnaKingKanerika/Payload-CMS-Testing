'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'
import React from 'react'

import { type FeedSettings, type FeedVideoData, YouTubeFeed } from '@/components/site/YouTubeFeed/YouTubeFeed'

/** The feed, redrawn with each change the editor makes (Payload Live Preview). */
export function LiveFeedPreview({
  initialData,
  serverURL,
  videos,
  channel,
  error,
}: {
  initialData: FeedSettings & { id: number }
  serverURL: string
  videos: FeedVideoData[]
  channel: { title: string; url: string; subscribers?: number | null } | null
  error: string | null
}) {
  const { data } = useLivePreview<FeedSettings & { id: number }>({ initialData, serverURL, depth: 0 })
  return <YouTubeFeed channel={channel} error={error} settings={data} videos={videos} />
}
