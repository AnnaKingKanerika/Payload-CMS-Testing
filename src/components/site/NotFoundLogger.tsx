'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/**
 * On the 404 page: tells Tools → 404 Log which address was not found (/next/not-found-hit), in the
 * background (sendBeacon: never slows the page). Runs in the browser because the 404 page is cached.
 * Automated browsers (navigator.webdriver) are not logged.
 */
export function NotFoundLogger() {
  const pathname = usePathname()
  const sent = useRef<string | null>(null)

  useEffect(() => {
    const path = window.location.pathname
    if (sent.current === path || navigator.webdriver) return
    sent.current = path
    const body = JSON.stringify({ path, referrer: document.referrer || null })
    try {
      if (navigator.sendBeacon?.('/next/not-found-hit', new Blob([body], { type: 'application/json' }))) return
    } catch {
      // fall back to fetch
    }
    fetch('/next/not-found-hit', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'same-origin' }).catch(() => undefined)
  }, [pathname])

  return null
}
