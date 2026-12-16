'use client'

import React, { useEffect, useRef, useState } from 'react'

import { useCarouselPaused } from './Carousel'

/**
 * A muted, looping background video that plays only while on screen (e.g. the active hero slide);
 * off-screen it pauses. It downloads when shown, or in a carousel when it is the next slide. Shows
 * the poster until it plays.
 *
 * `eager` (the first hero slide): the address and autoplay are in the server HTML, so the browser
 * downloads and starts the video while the page is still loading, without waiting for scripts.
 * In a carousel, its pause button stops the video too.
 */
export function AutoVideo({ src, poster, className, eager = false }: { src: string; poster?: string | null; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [load, setLoad] = useState(eager)
  const paused = useCarouselPaused()
  const pausedRef = useRef(paused)
  const shown = useRef(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // An eager video autoplays from the HTML; honour "reduce motion" once scripts run.
    if (eager && reduce) v.pause()
    const io = new IntersectionObserver(
      ([e]) => {
        shown.current = e.isIntersecting && e.intersectionRatio >= 0.5
        if (shown.current) {
          setLoad(true)
          if (!reduce && !pausedRef.current) void v.play().catch(() => undefined)
        } else v.pause()
      },
      { threshold: [0, 0.5] },
    )
    io.observe(v)
    // In a carousel, start downloading when the slide is next to the one shown, so it plays as it
    // slides in. Only while the carousel itself is on screen.
    const track = v.closest('.ks-car__track')
    if (!track) return () => io.disconnect()
    let trackSeen = false
    let besideShown = false
    const check = () => {
      if (trackSeen && besideShown) setLoad(true)
    }
    const near = new IntersectionObserver(
      ([e]) => {
        besideShown = e.isIntersecting
        check()
      },
      { root: track, rootMargin: '0px 100% 0px 100%' },
    )
    const seen = new IntersectionObserver(([e]) => {
      trackSeen = e.isIntersecting
      check()
    })
    near.observe(v)
    seen.observe(track)
    return () => {
      io.disconnect()
      near.disconnect()
      seen.disconnect()
    }
  }, [eager])

  // The carousel's pause / play button.
  useEffect(() => {
    pausedRef.current = paused
    const v = ref.current
    if (!v) return
    if (paused) v.pause()
    else if (shown.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) void v.play().catch(() => undefined)
  }, [paused])

  return (
    <video
      aria-hidden="true"
      autoPlay={eager}
      className={className}
      loop
      muted
      playsInline
      poster={poster ?? undefined}
      preload={load ? 'auto' : 'none'}
      ref={ref}
      src={load ? src : undefined}
    />
  )
}

/** YouTube video id from a youtu.be / youtube.com URL. */
export const youTubeId = (url?: string | null) =>
  url?.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? null

/**
 * A YouTube video shown as its poster with a play button; the YouTube player (and its scripts and
 * cookies) loads only after a click. Saves about 1 MB per video on page load.
 */
export function YouTube({ url, poster, title, className }: { url?: string | null; poster?: string | null; title: string; className?: string }) {
  const id = youTubeId(url)
  const [play, setPlay] = useState(false)
  if (!id) return null
  const thumb = poster || `/next/yt-thumb/${id}`
  return (
    <div className={`ks-yt${className ? ` ${className}` : ''}`}>
      {play ? (
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
        />
      ) : (
        <button aria-label={`Play video: ${title}`} className="ks-yt__poster" onClick={() => setPlay(true)} type="button">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" decoding="async" loading="lazy" src={thumb} />
          <span aria-hidden="true" className="ks-yt__play">
            <svg height="48" viewBox="0 0 68 48" width="68">
              <path d="M66.5 7.7A8.5 8.5 0 0 0 60.5 1.7C55.2.3 34 .3 34 .3S12.8.3 7.5 1.7a8.5 8.5 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.5 8.5 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.5 8.5 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="red" />
              <path d="M45 24 27 14v20z" fill="#fff" />
            </svg>
          </span>
        </button>
      )}
    </div>
  )
}
