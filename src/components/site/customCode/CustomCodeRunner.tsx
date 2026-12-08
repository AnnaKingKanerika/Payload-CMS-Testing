'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

export type SiteSnippet = {
  id: string
  code: string
  location: 'head' | 'body_start' | 'body_end'
  showOn: 'all' | 'include' | 'exclude'
  paths: string[]
}

const withSlash = (p: string) => (p.endsWith('/') ? p : `${p}/`)

/** "/services/*" → any address under /services/; otherwise the exact address (trailing slash optional). */
const pathMatches = (path: string, rule: string) => {
  if (rule.includes('*')) {
    const re = new RegExp(`^${rule.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)
    return re.test(path) || re.test(withSlash(path))
  }
  return withSlash(path) === withSlash(rule)
}

const showsOn = (s: SiteSnippet, path: string) =>
  s.showOn === 'all' ? true : s.showOn === 'include' ? s.paths.some((r) => pathMatches(path, r)) : !s.paths.some((r) => pathMatches(path, r))

/** Snippets for the whole site run once per visit (trackers, chat); page ones on every visit to the page. */
const ranOnce = new Set<string>()

/**
 * Adds a snippet's HTML where Elementor put it, and runs its scripts. Snippets written for
 * WordPress wait for "DOMContentLoaded" (or "load"), which has already happened when they are added:
 * those listeners are called straight away instead.
 */
function inject(s: SiteSnippet): Node[] {
  const tpl = document.createElement('template')
  tpl.innerHTML = s.code
  const target = s.location === 'head' ? document.head : document.body
  const before = s.location === 'body_start' ? document.body.firstChild : null
  const added: Node[] = []

  const docAdd = document.addEventListener
  const winAdd = window.addEventListener
  const late = (type: string) => type === 'DOMContentLoaded' || (type === 'load' && document.readyState === 'complete')
  const patch = (orig: typeof document.addEventListener, self: EventTarget) =>
    function (this: EventTarget, type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) {
      if (listener && late(type)) {
        setTimeout(() => (typeof listener === 'function' ? listener.call(self, new Event(type)) : listener.handleEvent(new Event(type))), 0)
        return
      }
      return listener ? orig.call(this, type, listener, options) : undefined
    } as typeof document.addEventListener
  document.addEventListener = patch(docAdd, document)
  window.addEventListener = patch(winAdd as typeof document.addEventListener, window) as typeof window.addEventListener
  try {
    for (const node of [...tpl.content.childNodes]) {
      let el: Node = node
      if (node instanceof HTMLScriptElement) {
        // A script made from HTML text does not run: make a new one with the same attributes.
        const script = document.createElement('script')
        for (const a of [...node.attributes]) script.setAttribute(a.name, a.value)
        script.text = node.text
        el = script
      }
      if (el instanceof Element) el.setAttribute('data-kc-code', s.id)
      target.insertBefore(el, before)
      added.push(el)
    }
  } catch (e) {
    console.error(`Custom Code ${s.id} failed`, e)
  } finally {
    document.addEventListener = docAdd
    window.addEventListener = winAdd
  }
  return added
}

/** Manage → Custom Code in the browser: adds the snippets for the page shown, again after each page change. */
export function CustomCodeRunner({ snippets }: { snippets: SiteSnippet[] }) {
  const pathname = usePathname()
  useEffect(() => {
    const path = pathname || '/'
    const pageNodes: Node[] = []
    for (const s of snippets) {
      if (!showsOn(s, path)) continue
      const once = s.showOn === 'all' || s.location === 'head'
      if (once) {
        if (ranOnce.has(s.id)) continue
        ranOnce.add(s.id)
        inject(s)
      } else {
        pageNodes.push(...inject(s))
      }
    }
    // Page-only code (styles, buttons) leaves with its page.
    return () => pageNodes.forEach((n) => n.parentNode?.removeChild(n))
  }, [pathname, snippets])
  return null
}
