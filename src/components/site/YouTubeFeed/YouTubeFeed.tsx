'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A YouTube feed on the website (Tools → YouTube Playlists), like Smash Balloon's: grid, carousel,
 * list or gallery of videos, played in a popup, in place or on YouTube. The videos come from the
 * server (src/lib/youtube/feed.ts), so titles are in the page's HTML for search engines; the player
 * (youtube-nocookie.com) only loads when a video is clicked.
 * Styles: youtube-feed.css, loaded with the block styles (src/blocks/blocks.css).
 */

export type FeedVideoData = { id: string; title: string; description: string; publishedAt: string; thumbnail: string }

export type FeedSettings = {
  id?: number | string
  layout?: 'grid' | 'carousel' | 'list' | 'gallery' | null
  columns?: number | null
  columnsTablet?: number | null
  columnsMobile?: number | null
  gap?: number | null
  radius?: number | null
  accentColor?: string | null
  perPage?: number | null
  loadMore?: boolean | null
  loadMoreText?: string | null
  playMode?: 'popup' | 'inline' | 'youtube' | null
  showTitle?: boolean | null
  showDate?: boolean | null
  showDescription?: boolean | null
  showPlayIcon?: boolean | null
  descriptionLength?: number | null
  heading?: string | null
  showChannel?: boolean | null
  subscribeButton?: boolean | null
  subscribeText?: string | null
  channelUrl?: string | null
}

export type YouTubeFeedProps = {
  settings: FeedSettings
  videos: FeedVideoData[]
  channel?: { title: string; url: string; subscribers?: number | null } | null
  /** Shown instead of the videos when YouTube gave none (editor preview only; visitors see nothing). */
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
const shorten = (s: string, n: number) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t
}
const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`
const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`

function PlayIcon() {
  return (
    <svg aria-hidden="true" className="kb-ytf__play" viewBox="0 0 68 48">
      <path className="kb-ytf__play-bg" d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.3.3 34 .3 34 .3S12.7.3 7.4 1.7a8.5 8.5 0 0 0-6 6C0 13 0 24 0 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.7 47.7 34 47.7 34 47.7s21.3 0 26.6-1.4a8.5 8.5 0 0 0 6-6C68 35 68 24 68 24s0-11-1.5-16.3z" />
      <path d="M27 34l18-10-18-10z" fill="#fff" />
    </svg>
  )
}

function Thumb({ video, playing, showPlayIcon }: { video: FeedVideoData; playing: boolean; showPlayIcon: boolean }) {
  // maxresdefault is sharper but missing for some videos (YouTube then sends a 120 px placeholder).
  const [src, setSrc] = useState(video.thumbnail)
  useEffect(() => {
    if (!video.thumbnail.includes('/hqdefault.jpg')) return
    const hq = video.thumbnail.replace('/hqdefault.jpg', '/maxresdefault.jpg')
    const probe = new Image()
    probe.onload = () => probe.naturalWidth > 120 && setSrc(hq)
    probe.src = hq
  }, [video.thumbnail])
  if (playing) {
    return (
      <div className="kb-ytf__media">
        <iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen src={embedUrl(video.id)} title={video.title} />
      </div>
    )
  }
  return (
    <div className="kb-ytf__media">
      <img alt={video.title} decoding="async" loading="lazy" src={src} />
      {showPlayIcon ? <PlayIcon /> : null}
    </div>
  )
}

export function YouTubeFeed({ settings: s, videos, channel, error }: YouTubeFeedProps) {
  const layout = s.layout ?? 'grid'
  const perPage = clamp(s.perPage, 1, 50, 6)
  const playMode = s.playMode ?? 'popup'
  const [shown, setShown] = useState(perPage)
  const [inline, setInline] = useState<string | null>(null)
  const [popup, setPopup] = useState<FeedVideoData | null>(null)
  const [current, setCurrent] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => setShown(perPage), [perPage])

  const closePopup = useCallback(() => {
    setPopup(null)
    lastFocus.current?.focus()
  }, [])
  useEffect(() => {
    if (!popup) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closePopup()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtn.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [popup, closePopup])

  if (!videos.length) return error ? <div className="kb-ytf__error">YouTube feed: {error}</div> : null

  const play = (v: FeedVideoData, i: number, e: React.MouseEvent | React.KeyboardEvent) => {
    if (layout === 'gallery') {
      e.preventDefault()
      setCurrent(i)
      setInline(v.id)
      return
    }
    if (playMode === 'youtube') return // the card is a link
    e.preventDefault()
    if (playMode === 'inline') setInline(v.id)
    else {
      lastFocus.current = e.currentTarget as HTMLElement
      setPopup(v)
    }
  }

  const style = {
    '--ytf-cols': clamp(s.columns, 1, 6, 3),
    '--ytf-cols-t': clamp(s.columnsTablet, 1, 4, 2),
    '--ytf-cols-m': clamp(s.columnsMobile, 1, 2, 1),
    '--ytf-gap': `${clamp(s.gap, 0, 60, 20)}px`,
    '--ytf-radius': `${clamp(s.radius, 0, 30, 12)}px`,
    ...(s.accentColor && HEX.test(s.accentColor) ? { '--ytf-accent': s.accentColor } : {}),
  } as React.CSSProperties

  // Carousel and gallery show every video (scrolling / thumbnails); grid and list page with Load more.
  const paged = layout === 'grid' || layout === 'list'
  const list = paged && s.loadMore !== false ? videos.slice(0, shown) : paged ? videos.slice(0, perPage) : videos
  const descLen = clamp(s.descriptionLength, 20, 1000, 150)
  const subscribeHref = s.channelUrl?.trim() || (channel?.url ? `${channel.url}${channel.url.includes('?') ? '&' : '?'}sub_confirmation=1` : '')

  const card = (v: FeedVideoData, i: number) => {
    const isPlaying = inline === v.id && playMode === 'inline' && layout !== 'gallery'
    const body = (
      <>
        <Thumb playing={isPlaying} showPlayIcon={s.showPlayIcon !== false} video={v} />
        {s.showTitle !== false || s.showDate !== false || s.showDescription ? (
          <div className="kb-ytf__text">
            {s.showTitle !== false ? <h3 className="kb-ytf__title">{v.title}</h3> : null}
            {s.showDate !== false && formatDate(v.publishedAt) ? <time className="kb-ytf__date" dateTime={v.publishedAt}>{formatDate(v.publishedAt)}</time> : null}
            {s.showDescription && v.description ? <p className="kb-ytf__desc">{shorten(v.description, descLen)}</p> : null}
          </div>
        ) : null}
      </>
    )
    const cls = `kb-ytf__item${layout === 'gallery' && i === current ? ' kb-ytf__item--active' : ''}`
    if (isPlaying) return <div className={cls} key={v.id} role="listitem">{body}</div>
    return (
      <a
        aria-label={`Play: ${v.title}`}
        className={cls}
        href={watchUrl(v.id)}
        key={v.id}
        onClick={(e) => play(v, i, e)}
        rel="noopener"
        role="listitem"
        target="_blank"
      >
        {body}
      </a>
    )
  }

  const scroll = (dir: 1 | -1) => {
    const el = track.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: 'smooth' })
  }
  const galleryVideo = videos[Math.min(current, videos.length - 1)]

  return (
    <section className={`kb-ytf kb-ytf--${layout}`} style={style}>
      {s.heading || (s.showChannel && channel?.title) ? (
        <header className="kb-ytf__header">
          {s.heading ? <h2 className="kb-ytf__heading">{s.heading}</h2> : null}
          {s.showChannel && channel?.title ? (
            <a className="kb-ytf__channel" href={channel.url} rel="noopener" target="_blank">
              {channel.title}
              {channel.subscribers ? <span> · {Intl.NumberFormat('en-US', { notation: 'compact' }).format(channel.subscribers)} subscribers</span> : null}
            </a>
          ) : null}
        </header>
      ) : null}

      {layout === 'gallery' && galleryVideo ? (
        <div className="kb-ytf__stage">
          <Thumb playing={inline === galleryVideo.id} showPlayIcon={s.showPlayIcon !== false} video={galleryVideo} />
          {inline !== galleryVideo.id ? (
            <button aria-label={`Play: ${galleryVideo.title}`} className="kb-ytf__stage-play" onClick={() => setInline(galleryVideo.id)} type="button" />
          ) : null}
          <div className="kb-ytf__text">
            <h3 className="kb-ytf__title">{galleryVideo.title}</h3>
            {s.showDescription && galleryVideo.description ? <p className="kb-ytf__desc">{shorten(galleryVideo.description, descLen)}</p> : null}
          </div>
        </div>
      ) : null}

      <div className="kb-ytf__viewport">
        {layout === 'carousel' ? (
          <button aria-label="Previous videos" className="kb-ytf__arrow kb-ytf__arrow--prev" onClick={() => scroll(-1)} type="button">
            ‹
          </button>
        ) : null}
        <div className="kb-ytf__items" ref={track} role="list">
          {list.map(card)}
        </div>
        {layout === 'carousel' ? (
          <button aria-label="Next videos" className="kb-ytf__arrow kb-ytf__arrow--next" onClick={() => scroll(1)} type="button">
            ›
          </button>
        ) : null}
      </div>

      {(paged && s.loadMore !== false && shown < videos.length) || (s.subscribeButton !== false && subscribeHref) ? (
        <div className="kb-ytf__footer">
          {paged && s.loadMore !== false && shown < videos.length ? (
            <button className="kb-ytf__more" onClick={() => setShown((n) => n + perPage)} type="button">
              {s.loadMoreText || 'Load More'}
            </button>
          ) : null}
          {s.subscribeButton !== false && subscribeHref ? (
            <a className="kb-ytf__subscribe" href={subscribeHref} rel="noopener" target="_blank">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z" />
              </svg>
              {s.subscribeText || 'Subscribe'}
            </a>
          ) : null}
        </div>
      ) : null}

      {popup ? (
        <div aria-label={popup.title} aria-modal="true" className="kb-ytf__modal" role="dialog">
          <div className="kb-ytf__modal-bg" onClick={closePopup} />
          <div className="kb-ytf__modal-box">
            <button aria-label="Close video" className="kb-ytf__modal-close" onClick={closePopup} ref={closeBtn} type="button">
              ×
            </button>
            <div className="kb-ytf__modal-player">
              <iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen src={embedUrl(popup.id)} title={popup.title} />
            </div>
            <p className="kb-ytf__modal-title">{popup.title}</p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
