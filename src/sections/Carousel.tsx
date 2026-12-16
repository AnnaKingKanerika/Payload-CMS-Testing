'use client'

import React, { Children, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

export type PerView = { desktop?: number | null; tablet?: number | null; mobile?: number | null } | null | undefined

const Chevron = ({ dir, size }: { dir: 'prev' | 'next'; size: number }) => (
  <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 24 24" width={size}>
    <path d={dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
  </svg>
)

/**
 * Event a slide dispatches (bubbling) to stop its carousel's autoplay for good, e.g. when a video
 * is opened: el.dispatchEvent(new Event(CAROUSEL_STOP, { bubbles: true })).
 */
export const CAROUSEL_STOP = 'ks-carousel-stop'

/** True while the visitor has paused the carousel (pause button): slides with their own motion, such as the hero videos, stop too. */
const PausedContext = createContext(false)
export const useCarouselPaused = () => useContext(PausedContext)

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Carousel used by the page sections (replaces Elementor's Swiper carousels): native scrolling
 * with snap points, so it also works by swiping and without JavaScript. Cards per view and the
 * gap are set per screen size through CSS variables (sections.css, .ks-car).
 * Autoplay pauses on hover / focus, while off-screen, in a background tab, and for visitors who
 * prefer reduced motion; it stops on CAROUSEL_STOP (e.g. a video was opened). With autoplay on, a
 * pause / play button (as the logo strip's, WCAG 2.2.2) stops the slides and any motion inside them.
 * Slides out of view are inert, so Tab and screen readers skip them (as the Elementor carousels).
 */
export function Carousel({
  children,
  label,
  perView,
  gap = [10, 10, 10],
  autoplay = 0,
  loop = true,
  arrows = true,
  dots = false,
  speed,
  stopOnInteraction = false,
  fraction = false,
  arrowSize = 24,
  className,
}: {
  children: React.ReactNode
  label: string
  perView?: PerView
  /** Gap in px: [desktop, tablet, mobile]. */
  gap?: [number, number, number]
  /** Seconds between slides; 0 = off. */
  autoplay?: number | null
  loop?: boolean
  arrows?: boolean
  dots?: boolean
  /** Slide change in ms (Elementor "Animation Speed"); unset = the browser's smooth scroll. */
  speed?: number
  /** Elementor "Pause on Interaction": an arrow / dot click stops the autoplay for good. */
  stopOnInteraction?: boolean
  /** A "3 / 11" counter beside the arrows (Elementor "fraction" pagination). */
  fraction?: boolean
  /** Arrow icon size in px. */
  arrowSize?: number
  className?: string
}) {
  const slides = Children.toArray(children)
  const track = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState({ index: 0, pages: 1, start: true, end: false })
  const hold = useRef(false)
  // Paused by the visitor (pause button), by CAROUSEL_STOP (e.g. a video opened) or by an arrow / dot
  // click with stopOnInteraction. The play button starts the autoplay again.
  const [paused, setPausedState] = useState(false)
  const pausedRef = useRef(false)
  const setPaused = useCallback((p: boolean) => {
    pausedRef.current = p
    setPausedState(p)
  }, [])
  // The pause button shows only once scripts run, with autoplay on and motion allowed.
  const [canPause, setCanPause] = useState(false)
  // The "3 / 11" counter is read out only after an arrow click, not on every autoplay step.
  const [announce, setAnnounce] = useState(!autoplay)

  const step = useCallback(() => {
    const t = track.current
    const first = t?.firstElementChild as HTMLElement | null
    if (!t || !first) return 0
    return first.offsetWidth + (parseFloat(getComputedStyle(t).columnGap) || 0)
  }, [])

  const update = useCallback(() => {
    const t = track.current
    if (!t) return
    const s = step() || 1
    const max = t.scrollWidth - t.clientWidth
    const visible = Math.max(1, Math.round((t.clientWidth + (parseFloat(getComputedStyle(t).columnGap) || 0)) / s))
    // Slides out of view leave the Tab order and the screen-reader reading.
    const box = t.getBoundingClientRect()
    if (box.width > 0)
      for (const el of Array.from(t.children) as HTMLElement[]) {
        const r = el.getBoundingClientRect()
        const shown = Math.min(r.right, box.right) - Math.max(r.left, box.left)
        el.inert = shown < Math.min(r.width, box.width) / 2
      }
    setState({
      index: Math.round(t.scrollLeft / s),
      pages: Math.max(1, slides.length - visible + 1),
      start: t.scrollLeft <= 2,
      end: t.scrollLeft >= max - 2,
    })
  }, [slides.length, step])

  /** Scrolls the track to `left`, in `speed` ms when set (snap off meanwhile), else smoothly. */
  const scrollTo = useCallback(
    (left: number) => {
      const t = track.current
      if (!t) return
      if (!speed || reducedMotion()) {
        t.scrollTo({ left, behavior: speed ? 'auto' : 'smooth' })
        return
      }
      const from = t.scrollLeft
      const start = performance.now()
      t.style.scrollSnapType = 'none'
      const frame = (now: number) => {
        const k = Math.min(1, (now - start) / speed)
        const ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
        t.scrollLeft = from + (left - from) * ease
        if (k < 1) requestAnimationFrame(frame)
        else t.style.scrollSnapType = ''
      }
      requestAnimationFrame(frame)
    },
    [speed],
  )

  const go = useCallback(
    (dir: 1 | -1) => {
      const t = track.current
      if (!t) return
      const max = t.scrollWidth - t.clientWidth
      const s = step() || 1
      if (loop && dir === 1 && t.scrollLeft >= max - 2) scrollTo(0)
      else if (loop && dir === -1 && t.scrollLeft <= 2) scrollTo(max)
      else scrollTo(Math.max(0, Math.min(max, (Math.round(t.scrollLeft / s) + dir) * s)))
    },
    [loop, scrollTo, step],
  )

  const goTo = (i: number) => scrollTo(i * step())
  /** A visitor used the arrows / dots: with stopOnInteraction the autoplay stops. */
  const interacted = () => {
    setAnnounce(true)
    if (stopOnInteraction && autoplay) setPaused(true)
  }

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

  // Autoplay: only while on screen, not hovered / focused / paused, tab visible, motion allowed.
  useEffect(() => {
    const el = root.current
    const stop = () => setPaused(true)
    el?.addEventListener(CAROUSEL_STOP, stop)
    if (!autoplay || slides.length < 2 || reducedMotion()) return () => el?.removeEventListener(CAROUSEL_STOP, stop)
    setCanPause(true)
    let onScreen = false
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.3 })
    if (el) io.observe(el)
    const timer = window.setInterval(() => {
      if (onScreen && !hold.current && !pausedRef.current && !document.hidden) {
        setAnnounce(false)
        go(1)
      }
    }, autoplay * 1000)
    return () => {
      io.disconnect()
      el?.removeEventListener(CAROUSEL_STOP, stop)
      window.clearInterval(timer)
    }
  }, [autoplay, go, setPaused, slides.length])

  const pv = {
    '--pv-d': perView?.desktop || 1,
    '--pv-t': perView?.tablet || perView?.desktop || 1,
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
      style={pv}
    >
      <div className="ks-car__track" ref={track}>
        <PausedContext.Provider value={paused}>
          {slides.map((slide, i) => (
            <div aria-label={`${i + 1} of ${slides.length}`} aria-roledescription="slide" className="ks-car__slide" key={i} role="group">
              {slide}
            </div>
          ))}
        </PausedContext.Provider>
      </div>
      {arrows && slides.length > 1 ? (
        <>
          <button aria-label="Previous" className="ks-car__arrow ks-car__arrow--prev" disabled={!loop && state.start} onClick={() => { interacted(); go(-1) }} type="button">
            <Chevron dir="prev" size={arrowSize} />
          </button>
          <button aria-label="Next" className="ks-car__arrow ks-car__arrow--next" disabled={!loop && state.end} onClick={() => { interacted(); go(1) }} type="button">
            <Chevron dir="next" size={arrowSize} />
          </button>
          {fraction ? (
            <p aria-live={announce ? 'polite' : 'off'} className="ks-car__fraction">
              <span>{Math.min(state.index + 1, slides.length)}</span> / <span>{slides.length}</span>
            </p>
          ) : null}
        </>
      ) : null}
      {dots && state.pages > 1 ? (
        <div className="ks-car__dots">
          {Array.from({ length: state.pages }, (_, i) => (
            <button
              aria-current={i === state.index ? 'true' : undefined}
              aria-label={`Go to slide ${i + 1}`}
              className="ks-car__dot"
              key={i}
              onClick={() => { interacted(); goTo(i) }}
              type="button"
            />
          ))}
        </div>
      ) : null}
      {canPause ? (
        <button
          aria-label={paused ? 'Play carousel' : 'Pause carousel'}
          aria-pressed={paused}
          className="ks-car__pause"
          onClick={() => {
            // An explicit "play" runs even while the button itself has focus or the mouse.
            if (paused) hold.current = false
            setPaused(!paused)
          }}
          type="button"
        />
      ) : null}
    </div>
  )
}
