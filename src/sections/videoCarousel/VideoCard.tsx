'use client'

import React, { useEffect, useRef, useState } from 'react'

import { CAROUSEL_STOP } from '../Carousel'
import { youTubeId } from '../media'

/**
 * A YouTube video as its poster with kanerika.com's orange play button. Clicking it stops the
 * carousel's autoplay and opens the video in a popup (as live's lightbox); the YouTube player
 * loads only then, and closing the popup (×, Esc or a click outside the video) stops it.
 */
export function VideoCard({ url, poster, title }: { url: string; poster?: string | null; title: string }) {
  const id = youTubeId(url)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  if (!id) return null

  const play = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.dispatchEvent(new Event(CAROUSEL_STOP, { bubbles: true }))
    setOpen(true)
  }

  return (
    <div className="ks-videos__card">
      <button aria-haspopup="dialog" aria-label={`Play video: ${title}`} className="ks-videos__poster" onClick={play} type="button">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" decoding="async" loading="lazy" src={poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`} />
        <svg aria-hidden="true" className="ks-videos__play" viewBox="0 0 64 64">
          <circle cx="32" cy="32" fill="#ff4f00" r="32" />
          <path d="M26 20.5v23L44 32z" fill="#fff" />
        </svg>
      </button>

      <dialog
        aria-label={title}
        className="ks-video-pop"
        onClick={(e) => {
          // A click on the dark backdrop (the dialog itself, outside the video) closes it.
          if (e.target === e.currentTarget) setOpen(false)
        }}
        onClose={() => setOpen(false)}
        ref={dialog}
      >
        <button aria-label="Close video" className="ks-video-pop__close" onClick={() => setOpen(false)} type="button">
          <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" />
          </svg>
        </button>
        <div className="ks-video-pop__frame">
          {open ? (
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
              title={title}
            />
          ) : null}
        </div>
      </dialog>
    </div>
  )
}
