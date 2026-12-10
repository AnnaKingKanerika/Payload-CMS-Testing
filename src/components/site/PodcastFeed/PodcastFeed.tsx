'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

import { LoadMoreLink } from '../LoadMoreLink/LoadMoreLink'

/**
 * A podcast on the website (Tools → Podcast Episodes): every episode as a compact player card, like
 * Spotify's episode player (cover, title, date · show, back 15 s / progress / forward 15 s, time
 * left, play), in a grid, newest first, with Load More. Each card is tinted from its own cover.
 * One episode plays at a time, on the page; the Spotify icon opens the show on Spotify. The episodes
 * come from the server (src/lib/podcast/feed.ts), so their titles are in the page's HTML.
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
  heading?: string | null
  listenUrl?: string | null
  /** A “Listen on Spotify” button above the episodes (off unless switched on). */
  listenButton?: boolean | null
  listenText?: string | null
}

export type PodcastFeedProps = {
  settings: PodcastFeedSettings
  episodes: PodcastEpisodeData[]
  /** The podcast's name, shown after each episode's date ("Aug 28 · The Digital Shift by Kanerika"). */
  showTitle?: string | null
  /** Shown instead of the episodes when the feed gave none (editor preview only; visitors see nothing). */
  error?: string | null
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const clamp = (n: unknown, min: number, max: number, dflt: number) => {
  const v = typeof n === 'number' && Number.isFinite(n) ? n : dflt
  return Math.max(min, Math.min(max, Math.round(v)))
}
/** "Aug 28" this year, "Aug 28, 2025" before (as Spotify writes it). */
const formatDate = (iso: string) => {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  const thisYear = d.getUTCFullYear() === new Date().getUTCFullYear()
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(thisYear ? {} : { year: 'numeric' }), timeZone: 'UTC' })
}
/** 813 → "13:33", 3725 → "1:02:05". */
const clock = (s: number) => {
  const t = Math.max(0, Math.round(s || 0))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const sec = String(t % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

const PlayIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
  </svg>
)
const PauseIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24">
    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
  </svg>
)
const SkipIcon = ({ forward }: { forward?: boolean }) => (
  <svg aria-hidden="true" style={forward ? undefined : { transform: 'scaleX(-1)' }} viewBox="0 0 24 24">
    <path d="M12 4.5V2l4 3.5-4 3.5V6.5A6.5 6.5 0 1 0 18.5 13h2A8.5 8.5 0 1 1 12 4.5Z" fill="currentColor" />
    <text fill="currentColor" fontFamily="inherit" fontSize="7.5" fontWeight="700" textAnchor="middle" x="12" y="16.2">
      15
    </text>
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

type PlayState = { id: string; time: number; duration: number; playing: boolean }

export function PodcastFeed({ settings: s, episodes, showTitle, error }: PodcastFeedProps) {
  const perPage = clamp(s.perPage, 1, 200, 10)
  const [shown, setShown] = useState(perPage)
  const [now, setNow] = useState<PlayState | null>(null)
  // One player for the whole feed: one episode at a time.
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => setShown(perPage), [perPage])
  useEffect(() => () => audio.current?.pause(), [])

  const player = useCallback(() => {
    if (audio.current) return audio.current
    const a = new Audio()
    a.preload = 'metadata'
    const sync = () => setNow((p) => (p ? { ...p, time: a.currentTime, duration: Number.isFinite(a.duration) ? a.duration : p.duration, playing: !a.paused } : p))
    for (const ev of ['timeupdate', 'durationchange', 'play', 'pause', 'ended']) a.addEventListener(ev, sync)
    audio.current = a
    return a
  }, [])

  const toggle = (ep: PodcastEpisodeData) => {
    const a = player()
    if (now?.id === ep.id) {
      if (a.paused) void a.play().catch(() => {})
      else a.pause()
      return
    }
    a.src = ep.audio
    setNow({ id: ep.id, time: 0, duration: ep.duration, playing: true })
    void a.play().catch(() => setNow((p) => (p ? { ...p, playing: false } : p)))
  }
  const seekTo = (ep: PodcastEpisodeData, t: number) => {
    const a = player()
    if (now?.id !== ep.id) {
      a.src = ep.audio
      setNow({ id: ep.id, time: t, duration: ep.duration, playing: false })
    }
    a.currentTime = Math.max(0, t)
    setNow((p) => (p ? { ...p, time: Math.max(0, t) } : p))
  }

  if (!episodes.length) return error ? <div className="kb-pcf__error">Podcast feed: {error}</div> : null

  const style = {
    '--pcf-cols': clamp(s.columns, 1, 4, 2),
    '--pcf-cols-t': clamp(s.columnsTablet, 1, 3, 1),
    '--pcf-cols-m': clamp(s.columnsMobile, 1, 2, 1),
    '--pcf-gap': `${clamp(s.gap, 0, 60, 24)}px`,
    '--pcf-radius': `${clamp(s.radius, 0, 30, 12)}px`,
    ...(s.accentColor && HEX.test(s.accentColor) ? { '--pcf-accent': s.accentColor } : {}),
  } as React.CSSProperties
  const canLoadMore = s.loadMore !== false
  const list = canLoadMore ? episodes.slice(0, shown) : episodes.slice(0, perPage)
  const listenUrl = s.listenUrl?.trim()
  const listenText = s.listenText?.trim() || 'Listen on Spotify'
  const showListen = Boolean(listenUrl && s.listenButton)

  return (
    <div className="kb-pcf" style={style}>
      {s.heading?.trim() || showListen ? (
        <div className="kb-pcf__header">
          {s.heading?.trim() ? <h3 className="kb-pcf__heading">{s.heading}</h3> : <span />}
          {showListen ? (
            <a className="kb-pcf__listen" href={listenUrl} rel="noopener" target="_blank">
              <SpotifyIcon />
              {listenText}
            </a>
          ) : null}
        </div>
      ) : null}
      <ul className="kb-pcf__items">
        {list.map((ep) => {
          const current = now?.id === ep.id ? now : null
          const duration = current?.duration || ep.duration
          const time = current?.time ?? 0
          const date = s.showDate !== false ? formatDate(ep.publishedAt) : ''
          const meta = [date, showTitle].filter(Boolean).join(' · ')
          return (
            <li className={`kb-pcf__item${current ? ' is-current' : ''}`} key={ep.id}>
              {/* The cover, blurred, tints the card (Spotify takes a colour from the cover). Covers come from the podcast host. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" aria-hidden="true" className="kb-pcf__bg" decoding="async" loading="lazy" src={ep.image} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" className="kb-pcf__cover" decoding="async" loading="lazy" src={ep.image} />
              <div className="kb-pcf__body">
                <h4 className="kb-pcf__title" title={ep.title}>
                  {ep.title}
                </h4>
                {meta ? <p className="kb-pcf__meta">{meta}</p> : null}
                <div className="kb-pcf__controls">
                  <button aria-label="Back 15 seconds" className="kb-pcf__skip" disabled={!current} onClick={() => seekTo(ep, time - 15)} type="button">
                    <SkipIcon />
                  </button>
                  <input
                    aria-label={`Position in ${ep.title}`}
                    className="kb-pcf__bar"
                    max={Math.max(1, Math.round(duration))}
                    min={0}
                    onChange={(e) => seekTo(ep, Number(e.target.value))}
                    step={1}
                    style={{ '--pcf-pos': `${duration ? Math.min(100, (time / duration) * 100) : 0}%` } as React.CSSProperties}
                    type="range"
                    value={Math.round(time)}
                  />
                  <button aria-label="Forward 15 seconds" className="kb-pcf__skip" disabled={!current} onClick={() => seekTo(ep, time + 15)} type="button">
                    <SkipIcon forward />
                  </button>
                  {s.showDuration !== false ? <span className="kb-pcf__time">{clock(current ? duration - time : duration)}</span> : null}
                  <button
                    aria-label={`${current?.playing ? 'Pause' : 'Play'}: ${ep.title}`}
                    className="kb-pcf__play"
                    onClick={() => toggle(ep)}
                    type="button"
                  >
                    {current?.playing ? <PauseIcon /> : <PlayIcon />}
                  </button>
                </div>
              </div>
              {listenUrl ? (
                <a aria-label={listenText} className="kb-pcf__spotify" href={listenUrl} rel="noopener" target="_blank">
                  <SpotifyIcon />
                </a>
              ) : null}
            </li>
          )
        })}
      </ul>
      {canLoadMore && shown < episodes.length ? (
        <div className="kb-pcf__footer">
          <LoadMoreLink label={s.loadMoreText?.trim() || 'Load More'} onMore={() => setShown((n) => n + perPage)} />
        </div>
      ) : null}
    </div>
  )
}
