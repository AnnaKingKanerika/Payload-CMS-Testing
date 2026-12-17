'use client'

import { Link, useConfig, useDocumentInfo, useFormFields, useUploadHandlers } from '@payloadcms/ui'
import { uploadRequiresServerValidation } from 'payload/shared'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import type { MediaUsage } from '../../../lib/admin/mediaUsage'

import './index.scss'

const cls = 'kc-mtools'

type Status = { kind: 'busy' | 'success' | 'error'; text: string } | null
type ErrorBody = { errors?: { message: string; data?: { errors?: { message: string }[] } }[]; message?: string }

const errorText = (body: ErrorBody, fallback: string) =>
  body.errors?.[0]?.data?.errors?.map((e) => e.message).join(' ') || body.errors?.map((e) => e.message).join(' ') || body.message || fallback

/** What the file picker offers: files of the same kind as the one being replaced. */
const acceptFor = (mime: string) => {
  const top = mime.split('/')[0]
  if (top === 'image' || top === 'video' || top === 'audio') return `${top}/*`
  return '.pdf,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.csv,.txt'
}

const extOf = (name: string) => (name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : '')
const baseOf = (name: string) => (name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name)

/**
 * "Used in": the pages, posts, templates and settings that use this media file, with links to edit
 * them (GET /api/media/:id/usage, src/lib/admin/mediaUsage.ts). The search reads every page's
 * layout and takes a few seconds, so in the Media Library pop-up it runs on a click (`auto` off).
 */
export function UsedIn({ api, auto = true, id, version }: { api: string; auto?: boolean; id: string; version?: string }) {
  const [state, setState] = useState<{ usages: MediaUsage[]; more: boolean } | 'idle' | 'loading' | 'error'>(auto ? 'loading' : 'idle')
  const [run, setRun] = useState(auto)

  // Another item (pop-up arrows): back to the button.
  useEffect(() => {
    setRun(auto)
    setState(auto ? 'loading' : 'idle')
  }, [auto, id])

  useEffect(() => {
    if (!run) return
    let alive = true
    setState('loading')
    fetch(`${api}/${id}/usage`, { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((body: { usages: MediaUsage[]; more: boolean }) => alive && setState(body))
      .catch(() => alive && setState('error'))
    return () => {
      alive = false
    }
  }, [api, id, version, run])

  return (
    <div className={`${cls}__used`}>
      <h4>Used in</h4>
      {state === 'idle' ? (
        <button className="kc-attach__button kc-attach__button--small" onClick={() => setRun(true)} type="button">
          Show where this file is used
        </button>
      ) : state === 'loading' ? (
        <p className={`${cls}__muted`}>Checking every page, post, template and setting… (a few seconds)</p>
      ) : state === 'error' ? (
        <p className={`${cls}__error`}>Could not check where this file is used. Reload to try again.</p>
      ) : !state.usages.length ? (
        <p className={`${cls}__muted`}>Not used on any page, post, template or setting.</p>
      ) : (
        <>
          <ul>
            {state.usages.map((u) => (
              <li key={`${u.slug}-${u.id ?? ''}`}>
                <Link href={u.adminURL} prefetch={false}>
                  {u.title}
                </Link>{' '}
                <span className={`${cls}__muted`}>
                  — {u.kind === 'global' ? 'Settings' : u.label}
                  {u.status === 'draft' ? ', Draft' : ''}
                  {u.trashed ? ', in Trash' : ''}
                  {u.via === 'field' ? ' (image / file field)' : ' (in the content)'}
                </span>
              </li>
            ))}
          </ul>
          {state.more ? <p className={`${cls}__muted`}>Showing the first {state.usages.length} places; there may be more.</p> : null}
        </>
      )}
    </div>
  )
}

/**
 * "Replace file" (WordPress Enable Media Replace): uploads a new file for this media item. It keeps
 * its ID (and its file name when the type is the same), so every place that uses it shows the new
 * file. With Vercel Blob the file goes from the browser to Blob first (no request size limit).
 */
export function ReplaceFile({
  api,
  item,
  onReplaced,
}: {
  api: string
  item: { id: string; filename: string; mimeType: string }
  onReplaced: (doc: Record<string, unknown>, message: string) => void
}) {
  const { getUploadHandler } = useUploadHandlers()
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>(null)

  const replace = async (file: File) => {
    const sameType = file.type === item.mimeType || (extOf(file.name) !== '' && extOf(file.name) === extOf(item.filename))
    const newName = sameType ? item.filename : `${baseOf(item.filename)}.${extOf(file.name)}`
    const ok = window.confirm(
      sameType
        ? `Replace “${item.filename}” with “${file.name}”?\n\nThe file keeps its name and address, so every page, post and template that uses it shows the new file. The old file is gone after this; it cannot be undone.`
        : `Replace “${item.filename}” with “${file.name}”?\n\nThe new file is a different type, so its name becomes “${newName}”. Pages that use this media item show the new file, but links typed by hand to “${item.filename}” stop working. The old file is gone after this; it cannot be undone.`,
    )
    if (!ok) return
    setStatus({ kind: 'busy', text: 'Uploading…' })
    try {
      let res: Response
      // Same check as uploads in the Media Library: Blob when it is set up, the server for SVG / XML.
      const viaBlob =
        typeof getUploadHandler({ collectionSlug: 'media' }) === 'function' &&
        !uploadRequiresServerValidation({ allowRestrictedFileTypes: false, filename: file.name, mimeType: file.type })
      if (viaBlob) {
        const { upload } = await import('@vercel/blob/client')
        const safe = file.name.replace(/[^\w.-]+/g, '-')
        const staged = await upload(`_replace/${item.id}/${safe}`, file, {
          access: 'public',
          handleUploadUrl: `${api}/${item.id}/replace-upload`,
          clientPayload: JSON.stringify({ mimeType: file.type }),
          ...(file.type ? { contentType: file.type } : {}),
          multipart: file.size > 50 * 1024 * 1024,
        })
        setStatus({ kind: 'busy', text: 'Replacing the file and making the image sizes…' })
        res = await fetch(`${api}/${item.id}/replace`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staged: staged.pathname, name: file.name, mimeType: file.type }),
        })
      } else {
        const form = new FormData()
        form.append('file', file)
        res = await fetch(`${api}/${item.id}/replace`, { method: 'POST', credentials: 'include', body: form })
      }
      const body = (await res.json().catch(() => ({}))) as ErrorBody & { doc?: Record<string, unknown>; message?: string }
      if (!res.ok || body.errors?.length || !body.doc) throw new Error(errorText(body, 'The file could not be replaced.'))
      const message = body.message || 'File replaced.'
      setStatus({ kind: 'success', text: message })
      onReplaced(body.doc, message)
    } catch (e) {
      const text = e instanceof Error ? e.message : 'The file could not be replaced.'
      setStatus({ kind: 'error', text: /size|large|exceed/i.test(text) && !/MB/.test(text) ? `${text} (see the limits in Media > Media Settings)` : text })
    }
  }

  return (
    <div className={`${cls}__replace`}>
      <input
        accept={acceptFor(item.mimeType)}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void replace(file)
        }}
        ref={input}
        type="file"
      />
      <button className="kc-attach__button kc-attach__button--small" disabled={status?.kind === 'busy'} onClick={() => input.current?.click()} type="button">
        Replace file
      </button>
      <p className={`${cls}__help`}>Upload a new version of this file. It keeps its ID and, for the same file type, its name and address.</p>
      {status ? (
        <p className={`${cls}__status ${cls}__status--${status.kind}`} role="status">
          {status.text}
        </p>
      ) : null}
    </div>
  )
}

/** Media edit screen, sidebar: Replace file and Used in (Media collection, ui field "mediaTools"). */
export function MediaToolsField() {
  const { config } = useConfig()
  const { docPermissions, id } = useDocumentInfo()
  const api = `${config.serverURL || ''}${config.routes.api}/media`
  const file = useFormFields(([fields]) => ({
    filename: typeof fields.filename?.value === 'string' ? fields.filename.value : '',
    mimeType: typeof fields.mimeType?.value === 'string' ? fields.mimeType.value : '',
  }))
  // The edit form still holds the old file's size and dimensions: start again from the saved item.
  const onReplaced = useCallback(() => {
    setTimeout(() => window.location.reload(), 1200)
  }, [])

  if (!id || !file.filename) return null
  return (
    <div className={cls}>
      {docPermissions?.update ? <ReplaceFile api={api} item={{ id: String(id), filename: file.filename, mimeType: file.mimeType }} onReplaced={onReplaced} /> : null}
      <UsedIn api={api} id={String(id)} />
    </div>
  )
}
