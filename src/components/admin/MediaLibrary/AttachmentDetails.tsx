'use client'

import { Link } from '@payloadcms/ui'
import React, { useEffect, useId, useRef, useState } from 'react'

import { LocalTime } from '../LocalTime'

import { ReplaceFile, UsedIn } from './MediaTools'
import { toMediaItem, versioned, type MediaItem } from './shared'

const cls = 'kc-attach'

type Editable = 'alt' | 'titleField' | 'caption' | 'description'

/** Field name in Payload for each editable box. */
const FIELD: Record<Editable, string> = {
  alt: 'alt',
  titleField: 'title',
  caption: 'caption',
  description: 'description',
}

const formatSize = (bytes?: number | null) => {
  if (!bytes) return '—'
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}


/**
 * WordPress "Attachment details" pop-up: big preview on the left; file facts and the editable
 * Alternative Text, Title, Caption and Description on the right, saved as you leave each box.
 * Arrows (and ← →) move to the previous or next item; Esc closes.
 */
export function AttachmentDetails({
  api,
  canDelete,
  canUpdate,
  editHref,
  hasNext,
  hasPrev,
  item,
  onClose,
  onDelete,
  onNext,
  onPrev,
  onSaved,
  usersBase,
}: {
  api: string
  canDelete: boolean
  canUpdate: boolean
  editHref: string
  hasNext: boolean
  hasPrev: boolean
  item: MediaItem
  onClose: () => void
  onDelete: (item: MediaItem) => void
  onNext: () => void
  onPrev: () => void
  onSaved: (item: MediaItem) => void
  usersBase: string
}) {
  const [values, setValues] = useState<Record<Editable, string>>({
    alt: item.alt,
    titleField: item.titleField,
    caption: item.caption,
    description: item.description,
  })
  const [status, setStatus] = useState<{ kind: 'saving' | 'saved' | 'error'; text: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const isImage = item.mimeType.startsWith('image/')
  const isVideo = item.mimeType.startsWith('video/')
  const fileURL = item.url ? new URL(item.url, window.location.origin).toString() : ''

  // Another item: show its values.
  useEffect(() => {
    setValues({ alt: item.alt, titleField: item.titleField, caption: item.caption, description: item.description })
    setStatus(null)
    setCopied(false)
  }, [item])

  // Keyboard: Esc closes, arrows move (not while typing in a box).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest('input, textarea')
      if (e.key === 'Escape') onClose()
      else if (!typing && e.key === 'ArrowLeft' && hasPrev) onPrev()
      else if (!typing && e.key === 'ArrowRight' && hasNext) onNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hasNext, hasPrev, onClose, onNext, onPrev])

  useEffect(() => {
    dialogRef.current?.focus()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  /** Saves one box when you leave it, as WordPress does. */
  const save = async (key: Editable) => {
    const original = key === 'titleField' ? item.titleField : item[key]
    if (values[key] === original) return
    setStatus({ kind: 'saving', text: 'Saving…' })
    try {
      const res = await fetch(`${api}/${item.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [FIELD[key]]: values[key] }),
      })
      const body = (await res.json().catch(() => ({}))) as { errors?: { message: string; data?: { errors?: { message: string }[] } }[] }
      if (!res.ok || body.errors?.length) {
        const msg =
          body.errors?.[0]?.data?.errors?.map((e) => e.message).join(' ') || body.errors?.map((e) => e.message).join(' ')
        throw new Error(msg || 'Could not save.')
      }
      const next: MediaItem = {
        ...item,
        alt: values.alt,
        titleField: values.titleField,
        caption: values.caption,
        description: values.description,
        title: values.titleField.trim() || values.alt.trim() || item.title,
      }
      onSaved(next)
      setStatus({ kind: 'saved', text: 'Saved.' })
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : 'Could not save.' })
    }
  }

  const copyURL = async () => {
    try {
      await navigator.clipboard.writeText(fileURL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const field = (key: Editable, label: string, opts: { rows?: number; help?: React.ReactNode } = {}) => (
    <div className={`${cls}__row`}>
      <label htmlFor={`${titleId}-${key}`}>{label}</label>
      <div>
        {opts.rows ? (
          <textarea
            id={`${titleId}-${key}`}
            onBlur={() => save(key)}
            onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
            rows={opts.rows}
            value={values[key]}
          />
        ) : (
          <input
            id={`${titleId}-${key}`}
            onBlur={() => save(key)}
            onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
            type="text"
            value={values[key]}
          />
        )}
        {opts.help}
      </div>
    </div>
  )

  return (
    <div className={`${cls}__backdrop`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div aria-labelledby={titleId} aria-modal="true" className={cls} ref={dialogRef} role="dialog" tabIndex={-1}>
        <header className={`${cls}__header`}>
          <h2 id={titleId}>Attachment details</h2>
          <div className={`${cls}__nav`}>
            <button aria-label="Previous media item" disabled={!hasPrev} onClick={onPrev} type="button">
              ‹
            </button>
            <button aria-label="Next media item" disabled={!hasNext} onClick={onNext} type="button">
              ›
            </button>
            <button aria-label="Close dialog" onClick={onClose} type="button">
              ×
            </button>
          </div>
        </header>

        <div className={`${cls}__body`}>
          <div className={`${cls}__preview`}>
            {isImage && item.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt={values.alt} src={versioned(item.url, item.updatedAt)} />
            ) : isVideo && item.url ? (
              <video controls src={versioned(item.url, item.updatedAt)} />
            ) : (
              <div className={`${cls}__file`}>
                <span>{item.filename.split('.').pop()?.toUpperCase()}</span>
                <p>{item.filename}</p>
              </div>
            )}
            <div className={`${cls}__preview-actions`}>
              <Link className={`${cls}__button`} href={`${editHref}/${item.id}`} prefetch={false}>
                Edit more details
              </Link>
            </div>
          </div>

          <aside className={`${cls}__info`}>
            <dl className={`${cls}__facts`}>
              <div>
                <dt>Uploaded on:</dt>
                <dd><LocalTime format="date" iso={item.createdAt} /></dd>
              </div>
              <div>
                <dt>Uploaded by:</dt>
                <dd>
                  {item.uploadedBy ? (
                    <Link href={`${usersBase}/${item.uploadedBy.id}`} prefetch={false}>
                      {item.uploadedBy.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt>File name:</dt>
                <dd>{item.filename}</dd>
              </div>
              <div>
                <dt>File type:</dt>
                <dd>{item.mimeType}</dd>
              </div>
              <div>
                <dt>File size:</dt>
                <dd>{formatSize(item.filesize)}</dd>
              </div>
              {item.width && item.height ? (
                <div>
                  <dt>Dimensions:</dt>
                  <dd>
                    {item.width} by {item.height} pixels
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className={`${cls}__fields`}>
              {isImage
                ? field('alt', 'Alternative Text', {
                    rows: 3,
                    help: (
                      <p className={`${cls}__help`}>
                        <a href="https://www.w3.org/WAI/tutorials/images/decision-tree/" rel="noopener noreferrer" target="_blank">
                          Learn how to describe the purpose of the image
                        </a>
                        . Filled in automatically on upload; check it fits the image.
                      </p>
                    ),
                  })
                : null}
              {field('titleField', 'Title')}
              {isImage ? field('caption', 'Image Caption', { rows: 3 }) : field('caption', 'Caption', { rows: 3 })}
              {field('description', 'Description', { rows: 3 })}

              <div className={`${cls}__row`}>
                <label htmlFor={`${titleId}-url`}>File URL:</label>
                <div>
                  <input id={`${titleId}-url`} readOnly type="text" value={fileURL} />
                  <button className={`${cls}__button ${cls}__button--small`} onClick={copyURL} type="button">
                    {copied ? 'Copied!' : 'Copy URL to clipboard'}
                  </button>
                </div>
              </div>

              <p className={`${cls}__status ${status ? `${cls}__status--${status.kind}` : ''}`} role="status">
                {status?.text ?? ''}
              </p>

              {canUpdate ? (
                <div className={`${cls}__row`}>
                  <span className={`${cls}__label`}>File:</span>
                  <ReplaceFile
                    api={api}
                    item={item}
                    onReplaced={(doc) => onSaved(toMediaItem(doc as Parameters<typeof toMediaItem>[0]))}
                  />
                </div>
              ) : null}

              <div className={`${cls}__row`}>
                <span className={`${cls}__label`} />
                <UsedIn api={api} auto={false} id={item.id} version={item.updatedAt} />
              </div>

              <p className={`${cls}__links`}>
                {item.url ? (
                  <a href={item.url} rel="noopener noreferrer" target="_blank">
                    View media file
                  </a>
                ) : null}
                {canDelete ? (
                  <>
                    {' | '}
                    <button className={`${cls}__delete`} onClick={() => onDelete(item)} type="button">
                      Delete permanently
                    </button>
                  </>
                ) : null}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
