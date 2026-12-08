import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import React from 'react'

import { feedSettings, feedVideos, findFeed } from '@/lib/youtube/server'

import '@/blocks/blocks.css'

import { LiveFeedPreview } from './LiveFeedPreview'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'YouTube feed preview', robots: { index: false, follow: false } }

/**
 * A YouTube feed as visitors see it, for the admin (Tools → YouTube Playlists → a feed → Live Preview).
 * Layout and text settings follow the editor as they type; a new playlist or channel shows after Save.
 */
export default async function YouTubeFeedPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const doc = await findFeed({ by: 'id', value: Number(id) })
  if (!doc) notFound()
  const { videos, channel, error, source } = await feedVideos(doc)

  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const proto = h.get('x-forwarded-proto')?.split(',')[0] ?? (host.startsWith('localhost') ? 'http' : 'https')

  return (
    <section style={{ margin: '3rem auto', maxWidth: 1240, padding: '0 1.25rem' }}>
      <p style={{ background: '#fff7e0', border: '1px solid #f0d58a', borderRadius: 6, fontSize: 14, margin: '0 0 1.5rem', padding: '0.6rem 0.9rem' }}>
        Preview of the feed “{doc.name}”: {videos.length} videos
        {source === 'rss' ? ' (the 15 newest: without a YouTube API key YouTube gives no more)' : ''}. Layout changes show as you
        type; a new playlist or channel shows after Save.
      </p>
      <LiveFeedPreview channel={channel ?? null} error={error ?? null} initialData={{ ...feedSettings(doc), id: doc.id }} serverURL={`${proto}://${host}`} videos={videos} />
    </section>
  )
}
