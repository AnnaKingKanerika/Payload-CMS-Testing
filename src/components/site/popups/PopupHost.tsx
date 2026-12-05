'use client'

import { usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import '@/blocks/blocks.css'
import { ELEMENTOR_ASSETS_VERSION } from '@/elementor/assetsVersion'
import { enhanceElementor, runScripts } from '@/elementor/ElementorInteractions'
import type { PopupContent, PopupRule } from '@/lib/popups/types'

import { type BuilderField, FormBuilderForm } from '../FormBuilderForm'
import './popups.css'

/**
 * The website's popups (Manage → Popups). One small script on every page:
 *  - links to a popup open it: "#popup-<slug>", and the old Elementor popup links of the migrated
 *    pages ("#elementor-action:action=popup:open&settings=<id>"), matched by the popup's Elementor id;
 *  - popups set to open by themselves on this page (after seconds, scrolling, inactivity, leaving,
 *    a sent form, or clicks on a CSS selector), at most as often as set;
 *  - a popup's content is loaded only when it opens, then shown in the browser's own dialog window
 *    (Esc closes it, keyboard focus stays inside, the page behind does not scroll).
 */

type Listing = { rules: PopupRule[]; links: Record<string, string> }

const STORE = 'kc-popup:'
const now = () => Date.now()

/** Whether a popup may open by itself again (its "Opens by itself at most" setting). */
function allowed(rule: PopupRule): boolean {
  try {
    if (rule.hideAfterForm && localStorage.getItem(`${STORE}${rule.key}:done`)) return false
    if (rule.frequency === 'always') return true
    if (rule.frequency === 'session') return !sessionStorage.getItem(`${STORE}${rule.key}`)
    const last = Number(localStorage.getItem(`${STORE}${rule.key}`) || 0)
    if (!last) return true
    if (rule.frequency === 'once') return false
    return now() - last > rule.days * 86_400_000
  } catch {
    return true
  }
}

function remember(rule: PopupRule) {
  try {
    if (rule.frequency === 'session') sessionStorage.setItem(`${STORE}${rule.key}`, '1')
    else if (rule.frequency !== 'always') localStorage.setItem(`${STORE}${rule.key}`, String(now()))
  } catch {
    /* private mode */
  }
}

/** The popup a link points to: "#popup-<slug>", or an Elementor popup action (open / close). */
function linkTarget(href: string, links: Record<string, string>): { open: string } | { close: true } | { dead: true } | null {
  const hash = href.startsWith('#') ? href : href.includes('#') && sameDocument(href) ? href.slice(href.indexOf('#')) : null
  if (!hash) return null
  const own = hash.match(/^#popup[-:]([\w-]+)$/)
  if (own) return { open: own[1] }
  if (!hash.startsWith('#elementor-action')) return null
  let decoded = hash
  try {
    decoded = decodeURIComponent(hash)
  } catch {
    /* keep */
  }
  if (/action=popup:close/.test(decoded)) return { close: true }
  const settings = decoded.match(/settings=([A-Za-z0-9+/=]+)/)?.[1]
  if (!/action=popup:open/.test(decoded) || !settings) return null
  try {
    const id = String((JSON.parse(atob(settings)) as { id?: string | number }).id ?? '')
    return links[id] ? { open: links[id] } : { dead: true }
  } catch {
    return { dead: true }
  }
}

function sameDocument(href: string) {
  try {
    const u = new URL(href, location.href)
    return u.origin === location.origin && u.pathname === location.pathname
  } catch {
    return false
  }
}

function ensureElementorCss() {
  for (const name of ['base-pre', 'base-post']) {
    if (document.querySelector(`link[href^="/elementor/${name}.css"]`)) continue
    const l = document.createElement('link')
    l.rel = 'stylesheet'
    l.href = `/elementor/${name}.css?v=${ELEMENTOR_ASSETS_VERSION}`
    document.head.appendChild(l)
  }
}

export function PopupHost() {
  const pathname = usePathname()
  const [listing, setListing] = useState<Listing>({ rules: [], links: {} })
  const [popup, setPopup] = useState<PopupContent | null>(null)
  const cache = useRef(new Map<string, Promise<PopupContent | null>>())
  const openRef = useRef<string | null>(null)
  const autoOpened = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)

  const load = useCallback((key: string) => {
    if (!cache.current.has(key)) {
      cache.current.set(
        key,
        fetch(`/next/popups/${encodeURIComponent(key)}`)
          .then((r) => (r.ok ? (r.json() as Promise<PopupContent>) : null))
          .catch(() => null),
      )
    }
    return cache.current.get(key)!
  }, [])

  const open = useCallback(
    async (key: string) => {
      if (openRef.current === key) return
      const content = await load(key)
      if (!content) return
      if (content.elementor) ensureElementorCss()
      openRef.current = key
      setPopup(content)
    },
    [load],
  )

  const close = useCallback(() => {
    openRef.current = null
    setPopup(null)
  }, [])

  // Which popups this page has (again after moving to another page without a reload).
  useEffect(() => {
    let live = true
    autoOpened.current = false
    fetch(`/next/popups?path=${encodeURIComponent(pathname || '/')}`)
      .then((r) => (r.ok ? (r.json() as Promise<Listing>) : null))
      .then((l) => live && l && setListing(l))
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [pathname])

  // Links and buttons that open (or close) a popup.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const el = e.target instanceof Element ? e.target : null
      if (!el) return
      const a = el.closest<HTMLAnchorElement>('a[href]')
      const t = a ? linkTarget(a.getAttribute('href') ?? '', listing.links) : null
      if (t) {
        e.preventDefault()
        if ('open' in t) void open(t.open)
        else if ('close' in t) close()
        return
      }
      const bySelector = listing.rules.find((r) => {
        if (!r.openSelector) return false
        try {
          return Boolean(el.closest(r.openSelector))
        } catch {
          return false
        }
      })
      if (bySelector) {
        e.preventDefault()
        void open(bySelector.key)
      }
    }
    // Capture: before Next.js's own link handling.
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [listing, open, close])

  // Popups that open by themselves: at most one per page view, each as often as allowed.
  useEffect(() => {
    const rules = listing.rules.filter((r) => r.delay !== null || r.scroll !== null || r.inactivity !== null || r.exit)
    if (!rules.length) return
    const offs: (() => void)[] = []
    const fire = (rule: PopupRule) => {
      if (autoOpened.current || openRef.current || !allowed(rule)) return
      autoOpened.current = true
      remember(rule)
      void open(rule.key)
      offs.forEach((off) => off())
    }
    for (const rule of rules) {
      if (!allowed(rule)) continue
      // Load the content ahead, so the window appears at once.
      void load(rule.key)
      if (rule.delay !== null) {
        const t = setTimeout(() => fire(rule), rule.delay * 1000)
        offs.push(() => clearTimeout(t))
      }
      if (rule.scroll !== null) {
        const onScroll = () => {
          const max = document.documentElement.scrollHeight - innerHeight
          if (max > 0 && (scrollY / max) * 100 >= rule.scroll!) fire(rule)
        }
        addEventListener('scroll', onScroll, { passive: true })
        offs.push(() => removeEventListener('scroll', onScroll))
      }
      if (rule.inactivity !== null) {
        let t = setTimeout(() => fire(rule), rule.inactivity * 1000)
        const reset = () => {
          clearTimeout(t)
          t = setTimeout(() => fire(rule), rule.inactivity! * 1000)
        }
        const events = ['mousemove', 'keydown', 'scroll', 'touchstart', 'click']
        events.forEach((ev) => addEventListener(ev, reset, { passive: true }))
        offs.push(() => (clearTimeout(t), events.forEach((ev) => removeEventListener(ev, reset))))
      }
      if (rule.exit) {
        const onLeave = (e: MouseEvent) => {
          if (!e.relatedTarget && e.clientY <= 0) fire(rule)
        }
        document.addEventListener('mouseout', onLeave)
        offs.push(() => document.removeEventListener('mouseout', onLeave))
      }
    }
    return () => offs.forEach((off) => off())
  }, [listing, open, load])

  // After a form is sent: popups set to follow it open; a form sent inside a popup stops that popup
  // opening by itself again (if so set).
  useEffect(() => {
    const onSent = (e: Event) => {
      const { form, element } = ((e as CustomEvent).detail ?? {}) as { form?: string; element?: Element }
      const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase()
      const name = norm(String(form ?? ''))
      if (openRef.current && element && body.current?.contains(element)) {
        try {
          localStorage.setItem(`${STORE}${openRef.current}:done`, '1')
        } catch {
          /* private mode */
        }
      }
      const rule = listing.rules.find((r) => r.afterForms.some((f) => norm(f) === name))
      if (rule) void open(rule.key)
    }
    document.addEventListener('kc:form-sent', onSent)
    return () => document.removeEventListener('kc:form-sent', onSent)
  }, [listing, open])

  // Show the window, then give its Elementor widgets their behaviour and run its scripts.
  useLayoutEffect(() => {
    const d = dialog.current
    if (!popup || !d) return
    if (!d.open) d.showModal()
    const root = body.current
    if (!root) return
    const parts = [...root.querySelectorAll<HTMLElement>('.kc-el')]
    const undo = parts.map((p) => enhanceElementor(p))
    void (async () => {
      for (const p of parts) await runScripts(p)
    })()
    return () => undo.forEach((u) => u())
  }, [popup])

  // A video popup starts its video at once (as Elementor's did).
  useEffect(() => {
    if (!popup?.look.video) return
    const play = body.current?.querySelector<HTMLElement>('.elementor-custom-embed-image-overlay')
    play?.click()
  }, [popup])

  if (!popup) return null
  const l = popup.look
  const fields = (popup.form?.fields ?? []).map((f) =>
    f.htmlString ? ({ ...f, html: <div dangerouslySetInnerHTML={{ __html: f.htmlString }} /> } as BuilderField) : (f as BuilderField),
  )
  return (
    <dialog
      aria-label={popup.title}
      className={`kc-popup kc-popup--${l.animation} kc-popup--${l.position}${l.video ? ' kc-popup--video' : ''} kc-popup-${popup.key}`}
      onCancel={(e) => (e.preventDefault(), close())}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog itself.
        if (l.closeOnBackdrop && e.target === e.currentTarget) close()
      }}
      ref={dialog}
      style={
        {
          '--kc-popup-width': `${l.width}px`,
          '--kc-popup-radius': `${l.radius}px`,
          '--kc-popup-padding': `${l.padding}px`,
          '--kc-popup-bg': l.background,
        } as React.CSSProperties
      }
    >
      <style dangerouslySetInnerHTML={{ __html: popup.css }} />
      <button aria-label="Close" className="kc-popup__close" onClick={close} type="button">
        <svg aria-hidden="true" height="20" viewBox="0 0 24 24" width="20">
          <path d="M18.3 5.71 12 12.01l-6.3-6.3-1.41 1.41 6.3 6.3-6.3 6.29 1.41 1.42 6.3-6.3 6.29 6.3 1.42-1.42-6.3-6.29 6.3-6.3z" fill="currentColor" />
        </svg>
      </button>
      <div className="kc-popup__box">
        <div className="kc-popup__body" dangerouslySetInnerHTML={{ __html: popup.html }} ref={body} />
        {popup.form ? (
          <div className="kc-popup__form fb-block">
            <FormBuilderForm
              confirmation={<div dangerouslySetInnerHTML={{ __html: popup.form.confirmationHtml }} />}
              fields={fields}
              formId={popup.form.id}
              formName={popup.form.name}
              recaptcha={popup.form.recaptcha !== false}
              redirectTo={popup.form.redirectTo}
              submitLabel={popup.form.submitLabel}
            />
          </div>
        ) : null}
      </div>
    </dialog>
  )
}
