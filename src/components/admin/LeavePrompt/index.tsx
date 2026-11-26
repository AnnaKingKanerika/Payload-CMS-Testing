'use client'

import { toast, useConfig, useDocumentInfo, useEditDepth, useForm, useFormModified } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import './index.scss'

type Status = { changed: boolean; draftVersionId: number | string | null }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export const unpublishedStatus = async (collection: string, id: string | number): Promise<Status> => {
  const r = await fetch(`/next/unpublished-changes?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(String(id))}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  return r.ok ? ((await r.json()) as Status) : { changed: false, draftVersionId: null }
}

/** Restores the live version: the draft edits are dropped (they stay in the Versions tab). */
export const discardChanges = async (collection: string, id: string | number) => {
  const r = await fetch('/next/unpublished-changes', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ collection, id }),
  })
  const data = (await r.json().catch(() => ({}))) as { error?: string }
  if (!r.ok) throw new Error(data.error || 'Discarding failed.')
}

const publicUrl = async (collection: string, id: string | number) => {
  const r = await fetch(`/next/public-url?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(String(id))}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  return r.ok ? ((await r.json()) as { path: string | null }).path : null
}

/**
 * "You've unpublished changes" when leaving the editor of a live page / post whose edits were
 * autosaved as a draft but not published: Discard Changes (back to the live version) or Publish
 * Now, then it goes where you clicked. Covers links in the admin (All Posts, the side menu, the top
 * bar); closing or reloading the tab gets the browser's own "Leave site?" warning instead.
 * Shown in the editor toolbar (admin.components.edit.beforeDocumentControls); not inside drawers.
 */
export function LeavePrompt() {
  const depth = useEditDepth()
  const { id, collectionSlug, hasPublishedDoc, hasPublishPermission, unpublishedVersionCount } = useDocumentInfo()
  const { config } = useConfig()
  const { submit } = useForm()
  const modified = useFormModified()
  const router = useRouter()
  const [target, setTarget] = useState<string | null>(null)
  const [draftVersionId, setDraftVersionId] = useState<number | string | null>(null)
  const [busy, setBusy] = useState<'discard' | 'publish' | null>(null)
  const modifiedRef = useRef(modified)
  const leaving = useRef(false)
  modifiedRef.current = modified

  const active = depth <= 1 && Boolean(id && collectionSlug && hasPublishedDoc)

  // Edits typed in the last moments are still waiting for autosave: let it finish (max ~5 s).
  const settle = useCallback(async () => {
    for (let i = 0; i < 25 && modifiedRef.current; i++) await sleep(200)
  }, [])

  const go = useCallback(
    (href: string) => {
      leaving.current = true
      setTarget(null)
      router.push(href)
    },
    [router],
  )

  // Links anywhere in the admin: checked before leaving.
  useEffect(() => {
    if (!active) return
    const onClick = (e: MouseEvent) => {
      if (leaving.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      if (a.closest('.kc-leave, [contenteditable="true"], .drawer')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || !url.pathname.startsWith(config.routes.admin)) return
      if (url.pathname === window.location.pathname) return
      e.preventDefault()
      e.stopPropagation()
      const href = `${url.pathname}${url.search}${url.hash}`
      void (async () => {
        await settle()
        const status = await unpublishedStatus(collectionSlug!, id!).catch(() => ({ changed: false, draftVersionId: null }))
        if (!status.changed) return go(href)
        setDraftVersionId(status.draftVersionId)
        setTarget(href)
      })()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [active, collectionSlug, id, config.routes.admin, settle, go])

  // Closing / reloading the tab: browsers only allow their own generic warning.
  useEffect(() => {
    if (!active) return
    const onUnload = (e: BeforeUnloadEvent) => {
      if (leaving.current || !(unpublishedVersionCount > 0 || modifiedRef.current)) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [active, unpublishedVersionCount])

  useEffect(() => {
    if (!target) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setTarget(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [target, busy])

  const discard = async () => {
    if (!target || busy) return
    setBusy('discard')
    try {
      await settle()
      await discardChanges(collectionSlug!, id!)
      toast.success('Changes discarded: the live version is unchanged.')
      go(target)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Discarding failed.')
    } finally {
      setBusy(null)
    }
  }

  const publish = async () => {
    if (!target || busy) return
    setBusy('publish')
    try {
      await settle()
      const before = await publicUrl(collectionSlug!, id!)
      const result = await submit({
        action: `${config.serverURL}${config.routes.api}/${collectionSlug}/${id}?depth=0`,
        overrides: { _status: 'published' },
      })
      if (!result?.res?.ok) throw new Error('Publishing failed: check the fields marked in red.')
      const after = await publicUrl(collectionSlug!, id!)
      if (before && after && before !== after) {
        // The address changed: stay, so the "add a redirect?" prompt can be answered first.
        setTarget(null)
        toast.info('Published. The address changed: choose whether to add a redirect, then leave.')
        return
      }
      toast.success('Published.')
      go(target)
    } catch (e) {
      setTarget(null)
      toast.error(e instanceof Error ? e.message : 'Publishing failed.')
    } finally {
      setBusy(null)
    }
  }

  if (!target) return null
  const compareHref = draftVersionId ? `${config.routes.admin}/collections/${collectionSlug}/${id}/versions/${draftVersionId}` : null

  return createPortal(
    <div className="kc-leave" onMouseDown={(e) => e.target === e.currentTarget && !busy && setTarget(null)} role="presentation">
      <div aria-labelledby="kc-leave-title" aria-modal="true" className="kc-leave__box" role="dialog">
        <h2 id="kc-leave-title">You&rsquo;ve unpublished changes</h2>
        <p>
          Your edits are saved as a draft, but the website still shows the published version. Publish them, or discard them to keep the live
          content as it is.
        </p>
        {compareHref ? (
          <p>
            <a href={compareHref} rel="noreferrer" target="_blank">
              Check the changes
            </a>{' '}
            (opens the comparison in a new tab)
          </p>
        ) : null}
        <div className="kc-leave__actions">
          <button className="kc-leave__discard" disabled={Boolean(busy)} onClick={discard} type="button">
            {busy === 'discard' ? 'Discarding…' : 'Discard Changes'}
          </button>
          {hasPublishPermission ? (
            <button className="kc-leave__publish" disabled={Boolean(busy)} onClick={publish} type="button">
              {busy === 'publish' ? 'Publishing…' : 'Publish Now'}
            </button>
          ) : null}
          <button className="kc-leave__stay" disabled={Boolean(busy)} onClick={() => setTarget(null)} type="button">
            Keep editing
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
