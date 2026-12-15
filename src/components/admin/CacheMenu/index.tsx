'use client'

import { useAuth } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import './index.scss'

const base = 'kc-cache'

type Scope = 'page' | 'section' | 'redirects' | 'feeds' | 'site'
type Status = { kind: 'ok' | 'error' | 'busy'; text: string } | null

const CONTENT = new Set(['posts', 'pages', 'case-studies', 'checklists', 'data-sheets', 'pillar-pages', 'webinars'])

/**
 * Admin bar → "Clear cache": clears one of the website's caches by hand, smallest first. Saves
 * already clear what they change (src/lib/site/siteCache.ts); this is for the rest. The server side
 * is /next/cache (who may clear what, the cool-down of "Whole website").
 */
export function CacheMenu() {
  const { user } = useAuth()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [address, setAddress] = useState('')
  const [below, setBelow] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [current, setCurrent] = useState<string | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const role = (user as { role?: string } | null)?.role
  const canSite = role === 'administrator' || role === 'editor'

  // The document being edited: its website address (published versions only).
  const match = pathname?.match(/\/collections\/([^/]+)\/(\d+)/)
  const collection = match?.[1]
  const id = match?.[2]
  useEffect(() => {
    setCurrent(null)
    if (!open || !collection || !id || !CONTENT.has(collection)) return
    const ctrl = new AbortController()
    fetch(`/next/public-url?collection=${encodeURIComponent(collection)}&id=${id}`, { credentials: 'include', signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { path?: string | null } | null) => setCurrent(d?.path ?? null))
      .catch(() => {})
    return () => ctrl.abort()
  }, [open, collection, id])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!confirm) return
    const t = setTimeout(() => setConfirm(false), 4000)
    return () => clearTimeout(t)
  }, [confirm])

  const clear = async (scope: Scope, path?: string) => {
    setStatus({ kind: 'busy', text: 'Clearing…' })
    try {
      const res = await fetch('/next/cache', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope, path }),
      })
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string }
      setStatus(body.ok ? { kind: 'ok', text: `Cleared: ${body.message}. Next visit builds it fresh.` } : { kind: 'error', text: body.error || 'Could not clear it.' })
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the server.' })
    }
  }

  const clearBrowser = async () => {
    setStatus({ kind: 'busy', text: 'Clearing…' })
    const res = await fetch('/next/cache?browser=1', { credentials: 'include', cache: 'no-store' }).catch(() => null)
    setStatus(res?.ok ? { kind: 'ok', text: 'This browser’s stored copies of the site are cleared. Reload open website tabs.' } : { kind: 'error', text: 'Could not clear this browser’s copies.' })
  }

  if (!user) return null

  return (
    <div className={base} ref={wrap}>
      <button
        aria-expanded={open}
        aria-haspopup="true"
        className={`kc-adminbar__item ${base}__toggle`}
        onClick={() => {
          setOpen((o) => !o)
          setStatus(null)
          setConfirm(false)
        }}
        type="button"
      >
        <svg aria-hidden="true" height="14" viewBox="0 0 20 20" width="14">
          <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6M16.5 3v4h-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
        <span>Clear cache</span>
      </button>

      {open ? (
        <div className={`${base}__panel`} role="menu">
          <p className={`${base}__group`}>Small: only what you name</p>

          {current ? (
            <button className={`${base}__row`} onClick={() => clear('page', current)} role="menuitem" type="button">
              <strong>This page</strong>
              <span className={`${base}__path`} title={current}>
                {current}
              </span>
            </button>
          ) : null}

          <form
            className={`${base}__address`}
            onSubmit={(e) => {
              e.preventDefault()
              void clear(below ? 'section' : 'page', address)
            }}
          >
            <label htmlFor="kc-cache-address">A page by its address</label>
            <div>
              <input id="kc-cache-address" onChange={(e) => setAddress(e.target.value)} placeholder="/blogs/post-name/" type="text" value={address} />
              <button disabled={!address.trim()} type="submit">
                Clear
              </button>
            </div>
            <label className={`${base}__check`}>
              <input checked={below} onChange={(e) => setBelow(e.target.checked)} type="checkbox" /> Also the pages under it (a listing and its next pages)
            </label>
          </form>

          <button className={`${base}__row`} onClick={() => clear('redirects')} role="menuitem" type="button">
            <strong>Redirect rules</strong>
            <span>After a redirect does not apply yet</span>
          </button>
          <button className={`${base}__row`} onClick={() => clear('feeds')} role="menuitem" type="button">
            <strong>YouTube &amp; podcast feeds</strong>
            <span>New videos or episodes show at once</span>
          </button>

          <p className={`${base}__group`}>Large</p>
          {canSite ? (
            <button
              className={`${base}__row ${base}__row--danger${confirm ? ` ${base}__row--confirm` : ''}`}
              onClick={() => (confirm ? (setConfirm(false), void clear('site')) : setConfirm(true))}
              role="menuitem"
              type="button"
            >
              <strong>{confirm ? 'Click again to clear every page' : 'Whole website'}</strong>
              <span>Every page is built again on its next visit (slower for a while)</span>
            </button>
          ) : null}
          <button className={`${base}__row`} onClick={clearBrowser} role="menuitem" type="button">
            <strong>My browser</strong>
            <span>Only your own browser’s stored files; you stay logged in</span>
          </button>

          {status ? (
            <p className={`${base}__status ${base}__status--${status.kind}`} role="status">
              {status.text}
            </p>
          ) : (
            <p className={`${base}__note`}>Publishing already clears the page it changes. Use these only when something still looks old.</p>
          )}
        </div>
      ) : null}
    </div>
  )
}
