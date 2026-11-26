'use client'

import { useDocumentInfo, useEditDepth } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import './index.scss'

type Entry = { at: string; by: string | null; status: 'published' | 'draft'; autosave: boolean; latest: boolean }
type History = { days: number; entries: Entry[]; last: Entry | null }

/** "26-11-2026, 4:12 pm" in the browser's own time zone. */
const when = (iso: string) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const pad = (n: number) => String(n).padStart(2, '0')
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}, ${time}`
}

const what = (e: Entry) => (e.status === 'published' ? 'Published' : e.autosave ? 'Draft (autosaved)' : 'Draft saved')

/**
 * "Latest Update" button in the editor toolbar. The popup lists who saved this document in the
 * last few days, newest first: "Jane updated – 26-11-2026, 4:12 pm (Latest)". Data from
 * /next/update-history; the names come from src/lib/admin/editHistory.ts (recordEditor).
 */
export function UpdateHistory() {
  const depth = useEditDepth()
  const { id, collectionSlug, lastUpdateTime } = useDocumentInfo()
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<History | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open || !id || !collectionSlug) return
    let alive = true
    setError(false)
    fetch(`/next/update-history?collection=${encodeURIComponent(collectionSlug)}&id=${encodeURIComponent(String(id))}`, {
      credentials: 'include',
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: History) => alive && setData(d))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [open, id, collectionSlug, lastUpdateTime])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // Not for new documents (nothing saved yet) or editors opened in a drawer.
  if (depth > 1 || !id) return null

  return (
    <>
      <button className="kc-history-btn" onClick={() => setOpen(true)} type="button">
        Latest Update
      </button>
      {open
        ? createPortal(
            <div className="kc-history" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)} role="presentation">
              <div aria-labelledby="kc-history-title" aria-modal="true" className="kc-history__box" role="dialog">
                <div className="kc-history__head">
                  <h2 id="kc-history-title">Latest Update</h2>
                  <button aria-label="Close" className="kc-history__close" onClick={() => setOpen(false)} type="button">
                    ×
                  </button>
                </div>
                <p className="kc-history__sub">Who worked on this in the last {data?.days ?? 3} days, newest first.</p>
                {error ? (
                  <p className="kc-history__empty">Could not load the history. Try again.</p>
                ) : !data ? (
                  <p className="kc-history__empty">Loading…</p>
                ) : data.entries.length ? (
                  <ol className="kc-history__list">
                    {data.entries.map((e, i) => (
                      <li key={`${e.at}-${i}`}>
                        <span className="kc-history__who">{e.by ?? 'Not recorded'}</span> updated – {when(e.at)}
                        {i === 0 ? <strong className="kc-history__latest"> (Latest)</strong> : null}
                        <span className={`kc-history__tag kc-history__tag--${e.status}`}>{what(e)}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="kc-history__empty">
                    No updates in the last {data.days} days.
                    {data.last ? (
                      <>
                        {' '}
                        Last update: <strong>{data.last.by ?? 'not recorded'}</strong>, {when(data.last.at)}.
                      </>
                    ) : null}
                  </p>
                )}
                <p className="kc-history__note">Older revisions are kept for 7 days (Versions tab).</p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
