'use client'

import React, { useState } from 'react'

/* Embed blocks: the same component in the editor and on the website. Nothing from another site
   loads until it is needed (generic embeds load lazily; X and YouTube only after a click). */

const ASPECTS: Record<string, string> = { '16:9': '16 / 9', '4:3': '4 / 3', '1:1': '1 / 1', '9:16': '9 / 16', '21:9': '21 / 9' }

/** Embeddable providers: the player URL for a page URL, or null. Only these sites are framed. */
export function embedSrc(raw?: string | null): { src: string; provider: string; aspect?: string; height?: number } | null {
  if (!raw) return null
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '')
  const yt = youTubeId(raw)
  if (yt && /(^|\.)youtube\.com$|^youtu\.be$|youtube-nocookie\.com$/.test(host)) {
    return { src: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`, provider: 'YouTube' }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = u.pathname.match(/(\d{6,})/)?.[1]
    if (id) return { src: `https://player.vimeo.com/video/${id}?dnt=1`, provider: 'Vimeo' }
  }
  if (host === 'loom.com') {
    const id = u.pathname.match(/\/(?:share|embed)\/([\w-]+)/)?.[1]
    if (id) return { src: `https://www.loom.com/embed/${id}`, provider: 'Loom' }
  }
  if (host === 'open.spotify.com') {
    const path = u.pathname.replace(/^\/embed/, '')
    if (/^\/(track|album|playlist|episode|show|artist)\//.test(path)) {
      return { src: `https://open.spotify.com/embed${path}`, provider: 'Spotify', height: /track|episode/.test(path) ? 152 : 352 }
    }
  }
  if (host === 'linkedin.com') {
    if (u.pathname.startsWith('/embed/')) return { src: u.toString(), provider: 'LinkedIn', height: 560 }
    const activity = u.pathname.match(/activity[-:](\d{10,})/)?.[1]
    if (activity) return { src: `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activity}`, provider: 'LinkedIn', height: 560 }
  }
  if ((host === 'google.com' || host.endsWith('.google.com')) && u.pathname.startsWith('/maps')) {
    if (u.pathname.startsWith('/maps/embed')) return { src: u.toString(), provider: 'Google Maps', aspect: '4:3' }
    const q = u.searchParams.get('q') ?? decodeURIComponent(u.pathname.match(/\/maps\/(?:place|search)\/([^/]+)/)?.[1] ?? '').replace(/\+/g, ' ')
    if (q) return { src: `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed`, provider: 'Google Maps', aspect: '4:3' }
  }
  if (host === 'calendly.com') return { src: u.toString(), provider: 'Calendly', height: 700 }
  if (host === 'figma.com') return { src: `https://www.figma.com/embed?embed_host=kanerika&url=${encodeURIComponent(u.toString())}`, provider: 'Figma' }
  return null
}

export type EmbedProps = { url?: string | null; caption?: string | null; aspect?: string | null; title?: string | null }

/** Embed: a video, map, post or player from a supported site; other addresses show as a link. */
export function EmbedBlock({ url, caption, aspect, title }: EmbedProps) {
  if (!url?.trim()) return <p className="kb-widget-empty">Paste the address to embed with “Edit” (YouTube, Vimeo, LinkedIn post, Google Maps, Spotify, Loom…).</p>
  const e = embedSrc(url)
  if (!e) {
    return (
      <figure className="kb-e-embed kb-e-embed--link">
        <a className="kb-e-linkcard" href={url} rel="noopener noreferrer" target="_blank">
          <span className="kb-e-linkcard__host">{hostOf(url)}</span>
          <span className="kb-e-linkcard__url">{title || url}</span>
        </a>
        {caption ? <figcaption>{caption}</figcaption> : null}
      </figure>
    )
  }
  const ratio = ASPECTS[aspect && aspect !== 'auto' ? aspect : (e.aspect ?? '16:9')]
  const style = e.height && (!aspect || aspect === 'auto') ? { height: e.height } : { aspectRatio: ratio }
  return (
    <figure className="kb-e-embed">
      <div className="kb-e-embed__frame" style={style}>
        <iframe
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          src={e.src}
          title={title || `${e.provider} embed`}
        />
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'Link'
  }
}

/** The ID and author of an X / Twitter post URL. */
const tweetOf = (url?: string | null) => {
  const m = url?.match(/(?:x|twitter)\.com\/([^/?#]+)\/status(?:es)?\/(\d+)/i)
  return m ? { user: m[1], id: m[2] } : null
}

export type XEmbedProps = { url?: string | null; caption?: string | null; text?: string | null }

/**
 * X Embed: a card with the post's link; "Show post" loads X's post view (no X script or cookies
 * before that click). Optional quote text shows the post's words without loading anything.
 */
export function XEmbedBlock({ url, caption, text }: XEmbedProps) {
  const [load, setLoad] = useState(false)
  const t = tweetOf(url)
  if (!t) return <p className="kb-widget-empty">Paste the address of a post on X with “Edit” (x.com/…/status/…).</p>
  return (
    <figure className="kb-e-x">
      {load ? (
        <iframe
          className="kb-e-x__frame"
          loading="lazy"
          src={`https://platform.twitter.com/embed/Tweet.html?id=${t.id}&dnt=true`}
          title={`Post by @${t.user} on X`}
        />
      ) : (
        <div className="kb-e-x__card">
          <div className="kb-e-x__head">
            <svg aria-hidden="true" fill="currentColor" height="20" viewBox="0 0 24 24" width="20">
              <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79zm-1.08 16.2h1.7L7.4 4.73H5.58z" />
            </svg>
            <span>@{t.user}</span>
          </div>
          {text ? <blockquote className="kb-e-x__text">{text}</blockquote> : null}
          <div className="kb-e-x__actions">
            <button className="kb-e-x__btn" onClick={() => setLoad(true)} type="button">
              Show post
            </button>
            <a className="kb-e-x__link" href={url as string} rel="noopener noreferrer" target="_blank">
              View on X
            </a>
          </div>
        </div>
      )}
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

export const youTubeId = (url?: string | null) => url?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/)?.[1] ?? null

/** "90", "1:30" or "1:02:03" (or a ?t=90 in the URL) as seconds. */
export const startSeconds = (start?: string | number | null, url?: string | null): number => {
  const raw = start ?? url?.match(/[?&](?:t|start)=(\d+)/)?.[1] ?? ''
  const parts = String(raw).trim().split(':').map(Number)
  if (!parts.length || parts.some((n) => !Number.isFinite(n))) return 0
  return parts.reduce((s, n) => s * 60 + n, 0)
}

export type YouTubeEmbedProps = { url?: string | null; start?: string | null; title?: string | null; caption?: string | null }

/** YouTube Embed: the video's poster with a play button; the player loads only after a click. */
export function YouTubeEmbedBlock({ url, start, title, caption }: YouTubeEmbedProps) {
  const [play, setPlay] = useState(false)
  const id = youTubeId(url)
  if (!id) return <p className="kb-widget-empty">Paste a YouTube video address with “Edit”.</p>
  const from = startSeconds(start, url)
  const name = title || 'YouTube video'
  return (
    <figure className="kb-e-yt">
      <div className="kb-e-yt__frame">
        {play ? (
          <iframe
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${from ? `&start=${from}` : ''}`}
            title={name}
          />
        ) : (
          <button aria-label={`Play video: ${name}`} className="kb-e-yt__poster" onClick={() => setPlay(true)} type="button">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" decoding="async" loading="lazy" src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} />
            <svg aria-hidden="true" className="kb-e-yt__play" height="48" viewBox="0 0 68 48" width="68">
              <path d="M66.5 7.7A8.5 8.5 0 0 0 60.5 1.7C55.2.3 34 .3 34 .3S12.8.3 7.5 1.7a8.5 8.5 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="red" />
              <path d="M45 24 27 14v20z" fill="#fff" />
            </svg>
          </button>
        )}
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}
