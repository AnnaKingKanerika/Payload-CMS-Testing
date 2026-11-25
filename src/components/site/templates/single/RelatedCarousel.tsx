'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

const Arrow = ({ dir }: { dir: 'left' | 'right' }) => (
  <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
  </svg>
)

/**
 * Related resources carousel (Elementor loop carousel): the cards side by side, two at a time on
 * desktop, with previous / next arrows. Plain scrolling (snap), so it also works by swiping.
 */
export function RelatedCarousel({ children, label }: { children: React.ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const t = track.current
    if (!t) return
    setEdges({ start: t.scrollLeft <= 2, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 2 })
  }, [])

  useEffect(() => {
    update()
    const t = track.current
    t?.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      t?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [update])

  const move = (dir: 1 | -1) => {
    const t = track.current
    const card = t?.firstElementChild as HTMLElement | null
    if (!t || !card) return
    const gap = parseFloat(getComputedStyle(t).columnGap || '0') || 0
    t.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: 'smooth' })
  }

  return (
    <div className="bp-carousel">
      <div aria-label={label} className="bp-carousel__track" ref={track} role="region" tabIndex={0}>
        {children}
      </div>
      <button aria-label="Previous" className="bp-carousel__arrow bp-carousel__arrow--prev" disabled={edges.start} onClick={() => move(-1)} type="button">
        <Arrow dir="left" />
      </button>
      <button aria-label="Next" className="bp-carousel__arrow bp-carousel__arrow--next" disabled={edges.end} onClick={() => move(1)} type="button">
        <Arrow dir="right" />
      </button>
    </div>
  )
}
