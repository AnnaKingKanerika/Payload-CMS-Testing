'use client'

import React, { useEffect, useRef, useState } from 'react'

/**
 * A podcast on the website (Tools → Podcast Episodes): every episode as a card (cover, date,
 * length, title, a line of description) in a grid, newest first, with Load More. Play starts the
 * episode in its card (one at a time); "Listen on Spotify" opens the show. The episodes come from
 * the server (src/lib/podcast/feed.ts), so their titles are in the page's HTML for search engines.
 * Styles: podcast-feed.css, loaded with the block styles (src/blocks/blocks.css).
 */

export type PodcastEpisodeData = {
  id: string
  title: string
  description: string
  publishedAt: string
  duration: number
  image: string
  audio: string
  link: string
}

export type PodcastFeedSettings = {
  id?: number | string
  columns?: number | null
  columnsTablet?: number | null
  columnsMobile?: number | null
  gap?: number | null
  radius?: number | null
  accentColor?: string | null
  perPage?: number | null
  loadMore?: boolean | null
  loadMoreText?: string | null
  showDate?: boolean | null
  showDuration?: boolean | null
  showDescription?: boolean | null
  descriptionLength?: number | null
  heading?: string | null
  listenUrl?: string | null
  listenText?: string | null
}

export type PodcastFeedProps = {
  settings: PodcastFeedSettings
  episodes: PodcastEpisodeData[]
  /** Shown instead of the episodes when the feed gave none (editor preview only; visitors see nothing). */
  error?: string | null
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const clamp = (n: unknown, min: number, max: number, dflt: number) => {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : dflt
  return Math.max(min, Math.min(max, Math.round(v)))
}
const formatDate = (iso: string) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : ''
}
const formatLength = (s: number) => {
  if (!s) return ''
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  return h ? `${h} hr ${m} min` : `${Math.max(1, m)} min`
}
const shorten = (s: string, n: number) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t
}

const PlayIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
  </svg>
)
const SpotifyIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path
      d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm4.82 15.15a.66.66 0 0 1-.9.22c-2.47-1.51-5.58-1.85-9.24-1.01a.65.65 0 1 1-.3-1.28c4-.91 7.44-.52 10.21 1.17.31.19.41.59.23.9Zm1.29-2.86a.82.82 0 0 1-1.13.27c-2.83-1.74-7.14-2.24-10.48-1.23a.82.82 0 1 1-.48-1.57c3.82-1.16 8.57-.6 11.82 1.4.39.24.51.75.27 1.13Zm.11-2.98C14.83 8.8 9.2 8.6 5.95 9.6a.98.98 0 1 1-.57-1.88c3.74-1.13 9.96-.91 13.88 1.42a.98.98 0 0 1-1.04 1.67Z"
      fill="currentColor"
    />
  </svg>
)

export function PodcastFeed({ settings: s, episodes, error }: PodcastFeedProps) {
  const perPage = clamp(s.perPage, 1, 200, 9)
  const [shown, setShown] = useState(perPage)
  const [playing, setPlaying] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => setShown(perPage), [perPage])

  // One episode at a time: starting one pauses the others.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const onPlay = (e: Event) => {
      el.querySelectorAll('audio').forEach((a) => a !== e.target && a.pause())
    }
    el.addEventListener('play', onPlay, true)
    return () => el.removeEventListener('play', onPlay, true)
  }, [])

  if (!episodes.length) return error ? <div className="kb-pcf__error">Podcast feed: {error}</div> : null

  const style = {
    '--pcf-cols': clamp(s.columns, 1, 6, 3),
    '--pcf-cols-t': clamp(s.columnsTablet, 1, 4, 2),
    '--pcf-cols-m': clamp(s.columnsMobile, 1, 2, 1),
    '--pcf-gap': `${clamp(s.gap, 0, 60, 24)}px`,
    '--pcf-radius': `${clamp(s.radius, 0, 30, 12)}px`,
    ...(s.accentColor && HEX.test(s.accentColor) ? { '--pcf-accent': s.accentColor } : {}),
  } as React.CSSProperties
  const canLoadMore = s.loadMore !== false
  const list = canLoadMore ? episodes.slice(0, shown) : episodes.slice(0, perPage)
  const descLength = clamp(s.descriptionLength, 40, 400, 140)
  const listenUrl = s.listenUrl?.trim()

  return (
    <div className="kb-pcf" ref={root} style={style}>
      {s.heading?.trim() || listenUrl ? (
        <div className="kb-pcf__header">
          {s.heading?.trim() ? <h3 className="kb-pcf__heading">{s.heading}</h3> : <span />}
          {listenUrl ? (
            <a className="kb-pcf__listen" href={listenUrl} rel="noopener" target="_blank">
              <SpotifyIcon />
              {s.listenText?.trim() || 'Listen on Spotify'}
            </a>
          ) : null}
        </div>
      ) : null}
      <ul className="kb-pcf__items">
        {list.map((ep) => {
          const isPlaying = playing === ep.id
          const date = s.showDate !== false ? formatDate(ep.publishedAt) : ''
          const length = s.showDuration !== false ? formatLength(ep.duration) : ''
          return (
            <li className="kb-pcf__item" key={ep.id}>
              <div className="kb-pcf__media">
                {/* Covers come from the podcast host as they are. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img alt="" decoding="async" loading="lazy" src={ep.image} />
                {!isPlaying ? (
                  <button aria-label={`Play: ${ep.title}`} className="kb-pcf__play" onClick={() => setPlaying(ep.id)} type="button">
                    <PlayIcon />
                  </button>
                ) : null}
              </div>
              <div className="kb-pcf__body">
                {date || length ? (
                  <p className="kb-pcf__meta">
                    {date}
                    {date && length ? <span aria-hidden="true"> · </span> : null}
                    {length}
                  </p>
                ) : null}
                <h4 className="kb-pcf__title">{ep.title}</h4>
                {s.showDescription !== false && ep.description ? <p className="kb-pcf__desc">{shorten(ep.description, descLength)}</p> : null}
                {isPlaying ? (
                  // Loaded only when Play is pressed, so the page does not download 180 audio files.
                  <audio autoPlay className="kb-pcf__audio" controls preload="none" src={ep.audio}>
                    <a href={ep.audio}>Download the episode</a>
                  </audio>
                ) : (
                  <button className="kb-pcf__listen-btn" onClick={() => setPlaying(ep.id)} type="button">
                    <PlayIcon /> Play episode
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {canLoadMore && shown < episodes.length ? (
        <div className="kb-pcf__footer">
          <button className="kb-pcf__more" onClick={() => setShown((n) => n + perPage)} type="button">
            {s.loadMoreText?.trim() || 'Load More'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
