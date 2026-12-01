'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

/**
 * A thin bar across the top of the screen from the moment a link is clicked until the next page is
 * shown, so a click always shows it was taken (pages can take a moment to load). Works for every
 * link on the site (menus, buttons, migrated pages, cards), with or without a full page load.
 */
export function NavigationProgress() {
  const pathname = usePathname()
  const [progress, setProgress] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const safety = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const stop = () => {
    clearInterval(timer.current)
    clearTimeout(safety.current)
    document.documentElement.classList.remove('kc-loading')
    setProgress((p) => (p === null ? null : 100))
    setTimeout(() => setProgress(null), 250)
  }

  // A new page is shown: finish the bar.
  useEffect(() => {
    stop()
  }, [pathname])

  useEffect(() => {
    const start = () => {
      clearInterval(timer.current)
      clearTimeout(safety.current)
      setProgress(8)
      document.documentElement.classList.add('kc-loading')
      // Moves quickly at first, then slower and slower, never reaching the end on its own.
      timer.current = setInterval(() => setProgress((p) => (p === null ? null : p + (90 - p) * 0.08)), 200)
      // Never left showing (a download, a link the browser kept on the same page…).
      safety.current = setTimeout(stop, 15000)
    }
    const onClick = (e: MouseEvent) => {
      // (Next.js links cancel the browser's own navigation and do it themselves, so a cancelled click
      // still counts; this runs first, in the capture phase.)
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return
      // Links that only open something on the page (tabs, accordions, menus).
      if (a.matches('[role="tab"], [role="button"], [aria-controls], [data-no-progress]') || a.closest('summary, .e-n-tab-title, .elementor-tab-title, .elementor-accordion-title')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin) return
      // Same page (only a #section, or the page itself): nothing loads.
      if (url.pathname === location.pathname && url.search === location.search) return
      // Files (PDFs…) open without a new page.
      if (/\.(pdf|zip|png|jpe?g|webp|svg|gif|mp4|docx?|xlsx?|pptx?)$/i.test(url.pathname)) return
      start()
    }
    // Back / forward.
    const onPop = () => start()
    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPop)
    // Returning to a page from the browser's back/forward cache.
    const onShow = (e: PageTransitionEvent) => e.persisted && stop()
    window.addEventListener('pageshow', onShow)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('pageshow', onShow)
      clearInterval(timer.current)
      clearTimeout(safety.current)
    }
  }, [])

  if (progress === null) return null
  return (
    <div aria-hidden className="kc-nav-progress" style={{ opacity: progress >= 100 ? 0 : 1 }}>
      <div className="kc-nav-progress__bar" style={{ transform: `scaleX(${progress / 100})` }} />
    </div>
  )
}
