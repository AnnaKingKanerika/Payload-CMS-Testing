'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'

import { pathMatches } from '@/lib/site/pathMatch'

import { adminBarData } from '../adminBarData'
import { popupData } from './popupData'

import type { PopupRule } from './types'

import './popup-tab.css'

/** The window itself: its code and content are downloaded only when a popup opens. */
const loadDialog = () => import('./PopupDialog')
const PopupDialog = dynamic(loadDialog, { ssr: false })

const KEY = 'kc-popup:'
const DAY = 86_400_000

const read = (store: Storage, key: string) => {
  try {
    return Number(store.getItem(key) || 0)
  } catch {
    return 0
  }
}
const write = (store: Storage, key: string, value: number | string) => {
  try {
    store.setItem(key, String(value))
  } catch {}
}

/** May it open by itself now? (Not after the visitor sent its form, nor more often than set.) */
function due(r: PopupRule): boolean {
  try {
    if (localStorage.getItem(`${KEY}sent:${r.slug}`)) return false
    if (r.frequency === 'session') return !sessionStorage.getItem(KEY + r.slug)
    if (r.frequency === 'day') return Date.now() - Number(localStorage.getItem(KEY + r.slug) || 0) > DAY
  } catch {
    // Storage blocked: treat as a first visit.
  }
  return true
}
function remember(r: PopupRule) {
  if (r.frequency === 'session') write(sessionStorage, KEY + r.slug, '1')
  if (r.frequency === 'day') write(localStorage, KEY + r.slug, Date.now())
  write(localStorage, `${KEY}times:${r.slug}`, read(localStorage, `${KEY}times:${r.slug}`) + 1)
}

/** Page views and visits of this visitor, for "Show after X page views / sessions". */
let counted: string | null = null
function countView(path: string) {
  if (counted === path) return
  counted = path
  write(localStorage, `${KEY}views`, read(localStorage, `${KEY}views`) + 1)
  if (!read(sessionStorage, `${KEY}visit`)) {
    write(sessionStorage, `${KEY}visit`, 1)
    write(localStorage, `${KEY}sessions`, read(localStorage, `${KEY}sessions`) + 1)
  }
}

const device = () => (innerWidth < 768 ? 'mobile' : innerWidth < 1025 ? 'tablet' : 'desktop')
function browser() {
  const ua = navigator.userAgent
  if (/Edg(e|A|iOS)?\//.test(ua)) return 'edge'
  if (/OPR\/|Opera/.test(ua)) return 'opera'
  if (/Firefox\/|FxiOS/.test(ua)) return 'firefox'
  if (/Chrome\/|CriOS/.test(ua)) return 'chrome'
  if (/Safari\//.test(ua)) return 'safari'
  return 'other'
}
const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|baidu|yandex|ecosia|ask|aol|naver|startpage|brave|qwant)\./
/** Where the visitor came from (the page before the first page of this visit). */
function source(): string | null {
  try {
    const host = new URL(document.referrer).hostname
    return host === location.hostname ? 'internal' : SEARCH.test(host) ? 'search' : 'external'
  } catch {
    return null
  }
}

/** Popups → Advanced rules, except "Hide for logged in users" (that one asks the server). */
function rulesMet(r: PopupRule): boolean {
  const x = r.rules
  const now = Date.now()
  if (x.views && read(localStorage, `${KEY}views`) < x.views) return false
  if (x.sessions && read(localStorage, `${KEY}sessions`) < x.sessions) return false
  if (x.upTo && read(localStorage, `${KEY}times:${r.slug}`) >= x.upTo) return false
  if (x.fromUrl && !x.fromUrl.some((u) => document.referrer.includes(u))) return false
  if (x.arrivingFrom && !x.arrivingFrom.includes(source() ?? '')) return false
  if (x.devices && !x.devices.includes(device())) return false
  if (x.browsers && !x.browsers.includes(browser())) return false
  if (x.start && now < Date.parse(x.start)) return false
  if (x.end && now > Date.parse(x.end)) return false
  return true
}

/** Popups → Triggers: calls `go` when the first switched-on one happens; returns the clean-up. */
function arm(t: PopupRule['triggers'], go: () => void): () => void {
  const offs: (() => void)[] = []
  const on = (target: EventTarget, type: string, fn: (e: Event) => void) => {
    target.addEventListener(type, fn, { passive: true })
    offs.push(() => target.removeEventListener(type, fn))
  }
  const after = (ms: number, fn: () => void) => {
    const id = setTimeout(fn, ms)
    offs.push(() => clearTimeout(id))
  }
  if (t.load !== undefined) after(t.load * 1000, go)
  if (t.scrollDown !== undefined || t.scrollUp) {
    let deepest = scrollY
    on(window, 'scroll', () => {
      const y = scrollY
      deepest = Math.max(deepest, y)
      const room = document.documentElement.scrollHeight - innerHeight
      if (t.scrollDown !== undefined && room > 0 && (y / room) * 100 >= t.scrollDown) go()
      if (t.scrollUp && y < deepest - 100) go()
    })
  }
  if (t.scrollTo) {
    let els: NodeListOf<Element> | null = null
    try {
      els = document.querySelectorAll(t.scrollTo)
    } catch {
      // An invalid selector typed in the admin: ignored.
    }
    if (els?.length) {
      const io = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && go())
      els.forEach((el) => io.observe(el))
      offs.push(() => io.disconnect())
    }
  }
  if (t.clicks) {
    let n = 0
    on(document, 'click', () => ++n >= (t.clicks as number) && go())
  }
  if (t.inactivity) {
    let id: ReturnType<typeof setTimeout>
    const wait = () => {
      clearTimeout(id)
      id = setTimeout(go, (t.inactivity as number) * 1000)
    }
    wait()
    for (const type of ['mousemove', 'keydown', 'scroll', 'touchstart', 'click']) on(window, type, wait)
    offs.push(() => clearTimeout(id))
  }
  if (t.exit) on(document, 'mouseout', (e) => !(e as MouseEvent).relatedTarget && (e as MouseEvent).clientY <= 0 && go())
  if (t.adblock) {
    after(1000, () => {
      const bait = document.createElement('div')
      bait.className = 'adsbox ad-banner ad-placement pub_300x250'
      bait.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px'
      bait.innerHTML = '&nbsp;'
      document.body.append(bait)
      requestAnimationFrame(() => {
        const blocked = !bait.offsetHeight || getComputedStyle(bait).display === 'none'
        bait.remove()
        if (blocked) go()
      })
    })
  }
  return () => offs.forEach((off) => off())
}

const sent = (slug: string) => {
  try {
    return Boolean(localStorage.getItem(`${KEY}sent:${slug}`))
  } catch {
    return false
  }
}
/** The minimised popup of this visit ("Book a meeting" tab), kept across pages until dismissed. */
const MINI = `${KEY}mini`
const store = (slug: string | null) => {
  try {
    if (slug) sessionStorage.setItem(MINI, slug)
    else sessionStorage.removeItem(MINI)
  } catch {}
}

const Calendar = () => (
  <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="18">
    <rect height="18" rx="2" width="18" x="3" y="4" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </svg>
)

/**
 * Opens a popup from links to #popup-<slug>, from its CSS selector, or by itself at its first
 * switched-on trigger (Popups → Triggers) when its conditions and advanced rules allow.
 * Closing it (×, Esc, a click outside) shrinks it to a round "Book a meeting" button bottom left,
 * above back to top (the chatbot is on the right), which opens it again; its own × removes it for
 * the visit. No tab after its form was sent, nor on the popup's excluded pages.
 */
export function PopupTriggers({ rules }: { rules: PopupRule[] }) {
  const path = usePathname()
  const [open, setOpen] = useState<string | null>(null)
  const [mini, setMini] = useState<string | null>(null)
  // The minimised popup is loaded (hidden) a moment after the page, so its button opens it at once.
  const [warm, setWarm] = useState(false)
  const close = useCallback(() => setOpen(null), [])
  const minimize = useCallback(() => {
    setOpen((slug) => {
      if (slug && !sent(slug)) {
        setMini(slug)
        setWarm(true)
        store(slug)
      }
      return null
    })
  }, [])
  const dismiss = () => {
    setMini(null)
    store(null)
  }

  // A tab left from an earlier page of this visit.
  useEffect(() => {
    try {
      const slug = sessionStorage.getItem(MINI)
      if (slug && rules.some((r) => r.slug === slug) && !sent(slug)) setMini(slug)
    } catch {}
  }, [rules])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null
      for (const r of rules) {
        let hit: Element | null | undefined = el?.closest(`a[href$="#popup-${r.slug}"]`)
        try {
          hit ||= r.selector ? el?.closest(r.selector) : null
        } catch {
          // An invalid selector typed in the admin: ignored.
        }
        if (hit) {
          e.preventDefault()
          setOpen(r.slug)
          return
        }
      }
    }
    document.addEventListener('click', onClick)
    const fromHash = location.hash.match(/^#popup-(.+)$/)?.[1]
    if (fromHash && rules.some((r) => r.slug === fromHash)) setOpen(fromHash)
    return () => document.removeEventListener('click', onClick)
  }, [rules])

  // Opening by itself: on this page's conditions and rules, at the first switched-on trigger.
  useEffect(() => {
    countView(path)
    let live = true
    const offs: (() => void)[] = []
    const onPage = (r: PopupRule) =>
      (!r.include.length || r.include.some((x) => pathMatches(path, x))) && !r.exclude.some((x) => pathMatches(path, x))
    for (const r of rules) {
      if (!Object.keys(r.triggers).length || !onPage(r) || !due(r) || !rulesMet(r)) continue
      const hide = r.rules.hideLoggedIn
      const user = hide ? adminBarData(path).then((d) => d.user) : Promise.resolve(null)
      void user.then((u) => {
        if (!live || (u && (hide === 'all' || hide?.includes(u.role ?? '')))) return
        // Its code and content are fetched ahead (small), so it shows without a wait when it opens.
        const early = setTimeout(() => (void loadDialog(), void popupData(r.slug)), 1500)
        offs.push(() => clearTimeout(early))
        const off = arm(r.triggers, () => {
          off()
          if (!due(r) || !rulesMet(r)) return
          remember(r)
          setOpen((o) => o ?? r.slug)
        })
        offs.push(off)
      })
    }
    return () => {
      live = false
      offs.forEach((off) => off())
    }
  }, [path, rules])

  const rule = rules.find((r) => r.slug === mini)
  const showTab = !open && rule && !rule.exclude.some((x) => pathMatches(path, x))

  useEffect(() => {
    if (!showTab || warm) return
    const t = setTimeout(() => setWarm(true), 2000)
    return () => clearTimeout(t)
  }, [showTab, warm])

  // Shown, or kept loaded behind the "Book a meeting" button (same key: not loaded again).
  const mounted = open ?? (showTab && warm ? rule.slug : null)
  return (
    <>
      {mounted ? <PopupDialog key={mounted} onClose={close} onMinimize={minimize} slug={mounted} visible={open === mounted} /> : null}
      {showTab ? (
        <div className="kc-pop-tab" onFocus={() => setWarm(true)} onPointerEnter={() => setWarm(true)}>
          <button className="kc-pop-tab__open" onClick={() => setOpen(rule.slug)} type="button">
            <Calendar />
            <span className="kc-pop-tab__label">Book a meeting</span>
          </button>
          <button aria-label="Hide" className="kc-pop-tab__hide" onClick={dismiss} type="button">
            <svg aria-hidden="true" height="10" viewBox="0 0 24 24" width="10">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.5" />
            </svg>
          </button>
        </div>
      ) : null}
    </>
  )
}
