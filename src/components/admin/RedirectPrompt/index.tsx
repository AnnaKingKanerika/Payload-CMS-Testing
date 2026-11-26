'use client'

import { toast, useDocumentInfo, useEditDepth } from '@payloadcms/ui'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import './index.scss'

type Change = { from: string; to: string }
type RedirectDoc = { id: number; from: string; isPattern?: boolean | null; to?: { type?: string | null; url?: string | null } | null }

const publicUrl = async (collection: string, id: string | number): Promise<string | null> => {
  const r = await fetch(`/next/public-url?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(String(id))}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  return r.ok ? ((await r.json()) as { path: string | null }).path : null
}

const api = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const r = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init })
  const body = await r.json().catch(() => null)
  if (!r.ok) throw new Error(body?.errors?.[0]?.message || `HTTP ${r.status}`)
  return body as T
}

/**
 * Yoast-style "the URL changed" prompt. After a save, if the published URL of this post / page is
 * different from before (new slug, category or parent), it offers a 301 redirect from the old URL.
 * The redirect points at the document itself (not a typed URL), so it follows later URL changes;
 * existing redirects that pointed at the old URL are updated too, so no redirect chains are made.
 * Shown in the editor toolbar (admin.components.edit.beforeDocumentControls); not inside drawers.
 */
export function RedirectPrompt() {
  const depth = useEditDepth()
  const { id, collectionSlug, lastUpdateTime } = useDocumentInfo()
  const known = useRef<string | null | undefined>(undefined)
  const [change, setChange] = useState<Change | null>(null)
  const [busy, setBusy] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  // The published URL when the editor opens, and again after every save.
  useEffect(() => {
    if (depth > 1 || !id || !collectionSlug) return
    let alive = true
    void publicUrl(collectionSlug, id)
      .then((now) => {
        if (!alive) return
        const before = known.current
        known.current = now
        if (before && now && before !== now) setChange({ from: before, to: now })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [depth, id, collectionSlug, lastUpdateTime])

  const addRedirect = useCallback(async () => {
    if (!change || !id || !collectionSlug) return
    setBusy(true)
    try {
      const data = {
        from: change.from,
        to: { type: 'reference', reference: { relationTo: collectionSlug, value: Number(id) } },
        type: '301',
        isPattern: false,
        note: `Added when the URL changed to ${change.to} (${new Date().toISOString().slice(0, 10)})`,
      }
      // One rule per old URL: update it if it exists.
      const same = await api<{ docs: RedirectDoc[] }>(`/api/redirects?where[from][equals]=${encodeURIComponent(change.from)}&depth=0&limit=1`)
      if (same.docs[0]) await api(`/api/redirects/${same.docs[0].id}`, { method: 'PATCH', body: JSON.stringify(data) })
      else await api('/api/redirects', { method: 'POST', body: JSON.stringify(data) })

      // Redirects typed to the old URL now go straight to the new one (no chain).
      const bare = change.from.replace(/\/$/, '')
      const pointing = await api<{ docs: RedirectDoc[] }>(
        `/api/redirects?where[or][0][to.url][equals]=${encodeURIComponent(change.from)}&where[or][1][to.url][equals]=${encodeURIComponent(bare)}&depth=0&limit=200`,
      )
      const chained = pointing.docs.filter((d) => d.to?.type === 'custom' && !d.isPattern)
      for (const r of chained) {
        await api(`/api/redirects/${r.id}`, { method: 'PATCH', body: JSON.stringify({ to: { type: 'custom', url: change.to } }) })
      }
      const n = chained.length
      const extra = n ? ` ${n} older redirect${n > 1 ? 's' : ''} now point${n > 1 ? '' : 's'} to the new URL too.` : ''
      toast.success(`Redirect added: ${change.from} → ${change.to}.${extra}`)
      setChange(null)
    } catch (e) {
      toast.error(`Could not add the redirect: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }, [change, id, collectionSlug])

  // Esc closes the prompt (same as "No, thanks").
  useEffect(() => {
    if (!change) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setChange(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [change, busy])

  if (!change || !mounted) return null
  return createPortal(
    <div className="kc-redirect-prompt" role="presentation">
      <div aria-labelledby="kc-redirect-prompt-title" aria-modal="true" className="kc-redirect-prompt__box" role="dialog">
        <h2 id="kc-redirect-prompt-title">The URL of this page has changed</h2>
        <p>
          Links and search results that use the old URL will show a “page not found” error. Add a redirect so visitors and search engines go to the new
          URL.
        </p>
        <dl className="kc-redirect-prompt__urls">
          <dt>Old URL</dt>
          <dd>
            <code>{change.from}</code>
          </dd>
          <dt>New URL</dt>
          <dd>
            <code>{change.to}</code>
          </dd>
        </dl>
        <div className="kc-redirect-prompt__actions">
          <button className="kc-redirect-prompt__primary" disabled={busy} onClick={addRedirect} type="button">
            {busy ? 'Adding…' : 'Add 301 redirect'}
          </button>
          <button className="kc-redirect-prompt__secondary" disabled={busy} onClick={() => setChange(null)} type="button">
            No, thanks
          </button>
        </div>
        <p className="kc-redirect-prompt__hint">You can edit or remove it later in Plugins → Redirects.</p>
      </div>
    </div>,
    document.body,
  )
}
