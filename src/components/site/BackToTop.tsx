'use client'

import React, { useEffect, useState } from 'react'

import { captureTracking } from './tracking'

/**
 * "Back to top" button on every page (frontend layout): appears after scrolling down a screen,
 * bottom right; scrolls smoothly to the top (instantly with reduced motion).
 */
export function BackToTop() {
  const [shown, setShown] = useState(false)

  // Also keeps this visit's UTM / GCLID values for form entries (tracking.ts).
  useEffect(() => captureTracking(), [])

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
    // Keyboard users continue from the top of the page.
    document.querySelector<HTMLElement>('.skip-link')?.focus({ preventScroll: true })
  }

  return (
    <button
      aria-label="Back to top"
      className={`back-to-top${shown ? ' back-to-top--shown' : ''}`}
      onClick={toTop}
      tabIndex={shown ? 0 : -1}
      title="Back to top"
      type="button"
    >
      <svg aria-hidden="true" fill="none" height="20" viewBox="0 0 24 24" width="20">
        <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
      </svg>
    </button>
  )
}
