'use client'

import React, { useEffect, useRef, useState } from 'react'
import { LocalTime } from '../LocalTime'

import { TYPE_OPTIONS, type MediaFilters, type MediaItem } from './shared'

const cls = 'kc-pick'

const formatSize = (bytes?: number | null) => {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const formatDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''

const extLabel = (item: MediaItem) => (item.filename.split('.').pop() ?? item.mimeType.split('/').pop() ?? 'file').toUpperCase()

type Props = {
  api: string
  canCreate: boolean
  close: () => void
  confirm: (item?: MediaItem) => void
  filters: MediaFilters
  go: (change: Partial<MediaFilters>) => void
  hasMore: boolean
  items: MediaItem[]
  loadMore: () => void
  loadingMore: boolean
  months: { value: string; label: string }[]
  notice: { kind: 'success' | 'error'; text: string } | null
  onNoticeClose: () => void
  onPick: (item: MediaItem | null) => void
  onSaved: (item: MediaItem) => void
  picked: MediaItem | null
  setTab: (tab: 'library' | 'upload') => void
  tab: 'library' | 'upload'
  totalDocs: number
  uploader: React.ReactNode
}

/** Alt text / Title of the picked file, saved when the field loses focus (as in WordPress). */
function DetailField({ api, item, name, label, multiline, onSaved }: { api: string; item: MediaItem; name: 'alt' | 'title'; label: string; multiline?: boolean; onSaved: (item: MediaItem) => void }) {
  const initial = name === 'alt' ? item.alt : item.titleField
  const [value, setValue] = useState(initial)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  useEffect(() => {
    setValue(initial)
    setState('idle')
  }, [item.id, initial])

  const save = async () => {
    if (value === initial) return
    setState('saving')
    try {
      const res = await fetch(`${api}/${item.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [name]: value }),
      })
      if (!res.ok) throw new Error()
      setState('saved')
      onSaved(name === 'alt' ? { ...item, alt: value } : { ...item, titleField: value, title: value || item.title })
    } catch {
      setState('error')
    }
  }

  const id = `${cls}-${name}`
  return (
    <div className={`${cls}__field`}>
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea id={id} onBlur={save} onChange={(e) => setValue(e.target.value)} rows={3} value={value} />
      ) : (
        <input id={id} onBlur={save} onChange={(e) => setValue(e.target.value)} type="text" value={value} />
      )}
      {state !== 'idle' ? (
        <span className={`${cls}__saved ${cls}__saved--${state}`}>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Could not save'}</span>
      ) : null}
    </div>
  )
}

/** The file's full address, with a button that copies it. */
function FileUrl({ url }: { url: string | null }) {
  const [copied, setCopied] = useState(false)
  if (!url) return null
  const full = /^https?:\/\//.test(url) ? url : `${window.location.origin}${url}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(full)
    } catch {
      // Older browsers / no permission: select the text so Ctrl+C works.
      const input = document.getElementById(`${cls}-url`) as HTMLInputElement | null
      input?.select()
      document.execCommand?.('copy')
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className={`${cls}__field`}>
      <label htmlFor={`${cls}-url`}>File URL</label>
      <input id={`${cls}-url`} onFocus={(e) => e.currentTarget.select()} readOnly type="text" value={full} />
      <button className={`${cls}__copy`} onClick={copy} type="button">
        {copied ? 'Copied!' : 'Copy URL to clipboard'}
      </button>
    </div>
  )
}

/**
 * The media library opened as a picker (Image block, Replace, an upload field's "Choose from
 * existing"), laid out like WordPress's "Select or Upload Media": a window with a close button,
 * Upload files / Media Library tabs, the grid, the picked file's Attachment details on the right,
 * and "Select" to confirm. Nothing changes until "Select" is pressed (or a file is double-clicked).
 */
export function PickerLayout(props: Props) {
  const { picked, items, filters, go } = props
  const searchRef = useRef<HTMLInputElement>(null)
  const gridRef = useRef<HTMLUListElement>(null)

  // The highlighted file is kept in view (e.g. the image being replaced).
  useEffect(() => {
    if (!picked) return
    requestAnimationFrame(() => gridRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }))
  }, [picked])

  // Esc closes the window.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [props])

  return (
    <div className={`kc-media kc-media--picker ${cls}`}>
      <header className={`${cls}__head`}>
        <h2>Select or Upload Media</h2>
        <button aria-label="Close" className={`${cls}__close`} onClick={props.close} title="Close" type="button">
          <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24">
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        </button>
      </header>

      <div className={`${cls}__tabs`} role="tablist">
        {props.canCreate ? (
          <button aria-selected={props.tab === 'upload'} className={`${cls}__tab`} onClick={() => props.setTab('upload')} role="tab" type="button">
            Upload files
          </button>
        ) : null}
        <button aria-selected={props.tab === 'library'} className={`${cls}__tab`} onClick={() => props.setTab('library')} role="tab" type="button">
          Media Library
        </button>
      </div>

      {props.notice ? (
        <div className={`kc-media__notice kc-media__notice--${props.notice.kind} ${cls}__notice`} role="status">
          <p>{props.notice.text}</p>
          <button aria-label="Dismiss" onClick={props.onNoticeClose} type="button">
            ×
          </button>
        </div>
      ) : null}

      <div className={`${cls}__body`}>
        {props.tab === 'upload' ? (
          <div className={`${cls}__upload`}>{props.uploader}</div>
        ) : (
          <div className={`${cls}__main`}>
            <div className={`${cls}__toolbar`}>
              <label>
                <span>Filter by type</span>
                <select onChange={(e) => go({ type: e.target.value as MediaFilters['type'] })} value={filters.type}>
                  {TYPE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Filter by date</span>
                <select onChange={(e) => go({ m: e.target.value })} value={filters.m}>
                  <option value="">All dates</option>
                  {props.months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <form
                className={`${cls}__search`}
                onSubmit={(e) => {
                  // The picker sits inside the post's edit form: without stopPropagation, Enter here
                  // also submits (saves) the post, which reloads the drawer and loses the picked file.
                  e.preventDefault()
                  e.stopPropagation()
                  go({ s: searchRef.current?.value.trim() ?? '' })
                }}
                role="search"
              >
                <label>
                  <span>Search media</span>
                  <input defaultValue={filters.s} key={filters.s} ref={searchRef} type="search" />
                </label>
              </form>
            </div>

            <div className={`${cls}__scroll`}>
              {items.length === 0 ? (
                <p className="kc-media__empty">No media items found.</p>
              ) : (
                <ul aria-label="Media items" className={`${cls}__grid`} ref={gridRef} role="listbox">
                  {items.map((item) => {
                    const on = picked?.id === item.id
                    return (
                      <li key={item.id}>
                        <button
                          aria-selected={on}
                          className={`${cls}__tile${on ? ` ${cls}__tile--on` : ''}`}
                          onClick={() => props.onPick(on ? null : item)}
                          onDoubleClick={() => props.confirm(item)}
                          role="option"
                          title={item.filename}
                          type="button"
                        >
                          {item.thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img alt="" loading="lazy" src={item.thumb} />
                          ) : (
                            <span className={`${cls}__file`}>{extLabel(item)}</span>
                          )}
                          <span className={`${cls}__tile-title`}>{item.title}</span>
                          {on ? (
                            <span aria-hidden="true" className={`${cls}__check`}>
                              ✓
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
              <div className={`${cls}__more`}>
                <span>
                  Showing {items.length.toLocaleString('en-US')} of {props.totalDocs.toLocaleString('en-US')} media items
                </span>
                {props.hasMore ? (
                  <button className="kc-media__button" disabled={props.loadingMore} onClick={props.loadMore} type="button">
                    {props.loadingMore ? 'Loading…' : 'Load more'}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}

        <aside aria-label="Attachment details" className={`${cls}__details`}>
          <h3>Attachment details</h3>
          {picked ? (
            <>
              <div className={`${cls}__preview`}>
                {picked.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt="" src={picked.thumb} />
                ) : (
                  <span className={`${cls}__file`}>{extLabel(picked)}</span>
                )}
              </div>
              <p className={`${cls}__filename`}>{picked.filename}</p>
              <p className={`${cls}__meta`}>
                <LocalTime format="date" iso={picked.createdAt} />
                <br />
                {formatSize(picked.filesize)}
                {picked.width && picked.height ? (
                  <>
                    <br />
                    {picked.width} by {picked.height} pixels
                  </>
                ) : null}
              </p>
              <a className={`${cls}__link`} href={`/admin/collections/media/${picked.id}`} rel="noopener" target="_blank">
                Edit more details ↗
              </a>
              <FileUrl url={picked.url} />
              {picked.mimeType.startsWith('image/') ? (
                <DetailField api={props.api} item={picked} label="Alt Text" multiline name="alt" onSaved={props.onSaved} />
              ) : null}
              <DetailField api={props.api} item={picked} label="Title" name="title" onSaved={props.onSaved} />
            </>
          ) : (
            <p className={`${cls}__hint`}>Click a file to see its details. Nothing changes until you press “Select”.</p>
          )}
        </aside>
      </div>

      <footer className={`${cls}__foot`}>
        <span className={`${cls}__chosen`}>{picked ? `Selected: ${picked.title}` : 'No file selected'}</span>
        <button className={`${cls}__cancel`} onClick={props.close} type="button">
          Cancel
        </button>
        <button className={`${cls}__select`} disabled={!picked} onClick={() => props.confirm()} type="button">
          Select
        </button>
      </footer>
    </div>
  )
}
