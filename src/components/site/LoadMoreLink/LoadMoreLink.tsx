'use client'

import React, { useEffect, useRef, useState } from 'react'

import './load-more-link.css'

/**
 * "Load More" / "View More" under a feed (YouTube Playlists, Podcast Episodes): coloured text with
 * an arrow. Clicked, it turns into a spinner for a moment, then the next items show.
 */
export function LoadMoreLink({ label, onMore, delay = 500 }: { label: string; onMore: () => void; delay?: number }) {
  const [loading, setLoading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])
  const click = () => {
    if (loading) return
    setLoading(true)
    timer.current = setTimeout(() => {
      onMore()
      setLoading(false)
    }, delay)
  }
  return (
    <button aria-busy={loading} className="kb-more-link" onClick={click} type="button">
      {loading ? (
        <span aria-label="Loading" className="kb-more-link__spinner" role="status" />
      ) : (
        <>
          <span>{label}</span>
          <svg aria-hidden="true" className="kb-more-link__arrow" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </>
      )}
    </button>
  )
}
