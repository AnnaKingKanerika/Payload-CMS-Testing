'use client'

import React, { Children, useCallback, useEffect, useRef, useState } from 'react'

import type { PerView } from '../Carousel'

const Chevron = ({ dir }: { dir: 'prev' | 'next' }) => (
  <svg aria-hidden="true" fill="none" height="25" viewBox="0 0 24 24" width="25">
    <path d={dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
  </svg>
)

/**
 * The shared Carousel (../Carousel.tsx) with a "3 / 11" counter instead of dots, as Elementor's
 * "fraction" pagination. Same markup and CSS variables (.ks-car), so sections.css styles it.
 * Candidate to merge into Carousel as a `pagination="fraction"` option.
 */
export function FractionCarousel({
  children,
  label,
  perView,
  gap = [24, 24, 24],
  autoplay = 0,
  className,
}: {
  children: React.ReactNode
  label: string
  perView?: PerView
  gap?: [number, number, number]
  autoplay?: number | null
  className?: string
}) {
  const slides = Children.toArray(children)
  const track = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const hold = useRef(false)

  const step = useCallback(() => {
    const t = track.current
    const first = t?.firstElementChild as HTMLElement | null
    if (!t || !first) return 0
    return first.offsetWidth + (parseFloat(getComputedStyle(t).columnGap) || 0)
  }, [])

  const update = useCallback(() => {
    const t = track.current
    if (t) setIndex(Math.round(t.scrollLeft / (step() || 1)))
  }, [step])

  const go = useCallback(
    (dir: 1 | -1) => {
      const t = track.current
      if (!t) return
      const max = t.scrollWidth - t.clientWidth
      if (dir === 1 && t.scrollLeft >= max - 2) t.scrollTo({ left: 0, behavior: 'smooth' })
      else if (dir === -1 && t.scrollLeft <= 2) t.scrollTo({ left: max, behavior: 'smooth' })
      else t.scrollBy({ left: dir * step(), behavior: 'smooth' })
    },
    [step],
  )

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

  useEffect(() => {
    if (!autoplay || slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let onScreen = false
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.3 })
    if (root.current) io.observe(root.current)
    const timer = window.setInterval(() => {
      if (onScreen && !hold.current && !document.hidden) go(1)
    }, autoplay * 1000)
    return () => {
      io.disconnect()
      window.clearInterval(timer)
    }
  }, [autoplay, go, slides.length])

  const style = {
    '--pv-d': perView?.desktop || 3,
    '--pv-t': perView?.tablet || perView?.desktop || 2,
    '--pv-m': perView?.mobile || 1,
    '--gap-d': `${gap[0]}px`,
    '--gap-t': `${gap[1]}px`,
    '--gap-m': `${gap[2]}px`,
  } as React.CSSProperties

  return (
    <div
      aria-label={label}
      aria-roledescription="carousel"
      className={`ks-car${className ? ` ${className}` : ''}`}
      onBlur={() => (hold.current = false)}
      onFocus={() => (hold.current = true)}
      onMouseEnter={() => (hold.current = true)}
      onMouseLeave={() => (hold.current = false)}
      ref={root}
      role="region"
      style={style}
    >
      <div className="ks-car__track" ref={track}>
        {slides.map((slide, i) => (
          <div aria-label={`${i + 1} of ${slides.length}`} aria-roledescription="slide" className="ks-car__slide" key={i} role="group">
            {slide}
          </div>
        ))}
      </div>
      {slides.length > 1 ? (
        <>
          <button aria-label="Previous" className="ks-car__arrow ks-car__arrow--prev" onClick={() => go(-1)} type="button">
            <Chevron dir="prev" />
          </button>
          <button aria-label="Next" className="ks-car__arrow ks-car__arrow--next" onClick={() => go(1)} type="button">
            <Chevron dir="next" />
          </button>
          <p aria-live="polite" className="ks-car__fraction">
            <span>{Math.min(index + 1, slides.length)}</span> / <span>{slides.length}</span>
          </p>
        </>
      ) : null}
    </div>
  )
}
