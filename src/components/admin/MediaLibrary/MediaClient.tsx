'use client'

import { Gutter, Link, useConfig, useListDrawerContext, useListQuery, useModal, useUploadHandlers } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { uploadRequiresServerValidation } from 'payload/shared'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { altProblem, titleFromFilename, titleProblem } from '../../../lib/admin/mediaText'
import { LocalTime } from '../LocalTime'

import { AttachmentDetails } from './AttachmentDetails'
import { PickerLayout } from './Picker'
import { takeReplaceTarget } from './replaceTarget'
import {
  filtersToSearch,
  filtersToWhere,
  PAGE_SIZE,
  toMediaItem,
  toQueryParams,
  TYPE_OPTIONS,
  type MediaData,
  type MediaFilters,
  type MediaItem,
} from './shared'

const cls = 'kc-media'

type Upload = { name: string; state: 'uploading' | 'done' | 'error'; message?: string }
/** A file chosen for upload, waiting for its title and alt text. */
type Pending = { file: File; title: string; alt: string; image: boolean }
type Notice = { kind: 'success' | 'error'; text: string } | null

const formatSize = (bytes?: number | null) => {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const formatDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''

/** Label for files without a preview, e.g. "PDF", "MP4". */
const extLabel = (item: MediaItem) => (item.filename.split('.').pop() ?? item.mimeType.split('/').pop() ?? 'file').toUpperCase()

export function MediaClient({ data }: { data: MediaData }) {
  const router = useRouter()
  const { config } = useConfig()
  const api = `${config.serverURL || ''}${config.routes.api}/media`
  // Vercel Blob client uploads (payload.config.ts clientUploads): the browser sends the file straight
  // to Blob, so files over Vercel's 4.5 MB request limit work. Not set up (local copy without a Blob
  // token): null, and the file goes to /api/media as before.
  const { getUploadHandler } = useUploadHandlers()
  // Opened as a picker (an upload field's "Choose from existing", the editor's Image block):
  // clicking a file chooses it, and filters change in place instead of navigating away.
  const drawer = useListDrawerContext()
  const picker = Boolean(drawer?.isInDrawer && drawer.onSelect)
  const { closeModal } = useModal()
  // The field's own limit (filterOptions, e.g. PDF only for Whitepaper PDF). Payload does not hand
  // the filter itself to a custom list view, only the files it found with it (useListQuery().data).
  // When that list is smaller than the library and all one type, the picker keeps to that type.
  const { data: listData } = useListQuery()
  const baseWhere = useMemo(() => {
    if (!picker || !listData || listData.totalDocs >= data.totalDocs) return null
    const types = [...new Set((listData.docs as { mimeType?: string }[]).map((d) => d.mimeType).filter(Boolean))]
    if (types.length === 1) return { mimeType: { equals: types[0] } }
    if (types.length && types.every((t) => t!.startsWith('image/'))) return { mimeType: { like: 'image/' } }
    return null
  }, [picker, listData, data.totalDocs])
  const pdfOnly = baseWhere?.mimeType && 'equals' in baseWhere.mimeType && baseWhere.mimeType.equals === 'application/pdf'
  /** Picker: the file clicked (shown in Attachment details; "Select" confirms it). */
  const [picked, setPicked] = useState<MediaItem | null>(null)
  const [pickerTab, setPickerTab] = useState<'library' | 'upload'>('library')
  const [filters, setFilters] = useState<MediaFilters>(data.filters)
  useEffect(() => setFilters(data.filters), [data.filters])

  // Opened by an image's "Replace": start with that image highlighted and its details shown.
  useEffect(() => {
    if (!picker) return
    const filename = takeReplaceTarget()
    if (!filename) return
    const loaded = data.items.find((i) => i.filename === filename)
    if (loaded) {
      setPicked(loaded)
      return
    }
    let alive = true
    fetch(`${api}?where[filename][equals]=${encodeURIComponent(filename)}&limit=1&depth=1`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((body: { docs?: Parameters<typeof toMediaItem>[0][] }) => {
        const doc = body.docs?.[0]
        if (!alive || !doc) return
        const item = toMediaItem(doc)
        // Not among the first files loaded: show it first so it can be seen highlighted.
        setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [item, ...prev]))
        setPicked(item)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
    // Runs once, when the picker opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [items, setItems] = useState<MediaItem[]>(data.items)
  const [hasMore, setHasMore] = useState(data.hasMore)
  const [totalDocs, setTotalDocs] = useState(data.totalDocs)
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [bulk, setBulk] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [uploaderOpen, setUploaderOpen] = useState(false)
  const [uploads, setUploads] = useState<Upload[]>([])
  const [pending, setPending] = useState<Pending[]>([])
  const [triedUpload, setTriedUpload] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  /** Index of the item open in Attachment details, or null. */
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  // New server data (filters changed, upload or delete finished): start over from page 1.
  useEffect(() => {
    // The server list does not know the field's limit: load the allowed files instead.
    if (baseWhere) {
      setItems([])
      void reload(filters)
      return
    }
    setItems(data.items)
    setHasMore(data.hasMore)
    setTotalDocs(data.totalDocs)
    setPage(1)
    setSelected(new Set())
  }, [data.items, data.hasMore])

  /** One page of items for the given filters, from the REST API. */
  const fetchPage = async (f: MediaFilters, pageNo: number) => {
    const own = filtersToWhere(f)
    const where = baseWhere ? (Object.keys(own).length ? { and: [baseWhere, own] } : baseWhere) : own
    const params = toQueryParams(where, 'where')
    params.set('limit', String(PAGE_SIZE))
    params.set('page', String(pageNo))
    params.set('depth', '1')
    params.set('sort', '-createdAt')
    const res = await fetch(`${api}?${params}`, { credentials: 'include' })
    return (await res.json()) as { docs: Parameters<typeof toMediaItem>[0][]; hasNextPage: boolean; totalDocs: number }
  }

  /** Reloads page 1 in place (picker mode, where the page address must not change). */
  const reload = async (f: MediaFilters) => {
    try {
      const body = await fetchPage(f, 1)
      setItems(body.docs.map(toMediaItem))
      setHasMore(body.hasNextPage)
      setTotalDocs(body.totalDocs)
      setPage(1)
    } catch {
      setNotice({ kind: 'error', text: 'Could not load the media files. Try again.' })
    }
  }

  const go = (change: Partial<MediaFilters>) => {
    const next = { ...filters, ...change }
    if (picker) {
      setFilters(next)
      void reload(next)
    } else router.push(`${data.baseHref}${filtersToSearch(next)}`)
  }

  // --- Load more (WordPress grid loads 80 at a time) ---
  const loadMore = async () => {
    setLoadingMore(true)
    try {
      const body = await fetchPage(filters, page + 1)
      setItems((prev) => [...prev, ...body.docs.map(toMediaItem)])
      setHasMore(body.hasNextPage)
      setPage((p) => p + 1)
    } catch {
      setNotice({ kind: 'error', text: 'Could not load more items. Try again.' })
    } finally {
      setLoadingMore(false)
    }
  }

  // --- Upload (drag and drop or Select Files) ---
  const uploadFiles = async (files: FileList | File[]) => {
    let list = Array.from(files)
    if (!list.length) return
    // The same file again (same name and size already in the library): ask first. Uploading it
    // anyway keeps both, the new one named "name-1.ext".
    const again: File[] = []
    for (const f of list) {
      const r = await fetch(`${api}?where[filename][equals]=${encodeURIComponent(f.name)}&where[filesize][equals]=${f.size}&limit=1&depth=0`, {
        credentials: 'include',
      })
        .then((x) => (x.ok ? x.json() : null))
        .catch(() => null)
      if (r?.totalDocs) again.push(f)
    }
    if (again.length) {
      const names = again.map((f) => `• ${f.name}`).join('\n')
      const keep = window.confirm(
        `${again.length === 1 ? 'This file is' : 'These files are'} already in the Media Library:\n\n${names}\n\nUpload again anyway? OK = upload a copy (named “…-1”), Cancel = skip ${again.length === 1 ? 'it' : 'them'}.`,
      )
      if (!keep) list = list.filter((f) => !again.includes(f))
      if (!list.length) return
    }
    // Every file needs a title, every image alt text (Media collection): asked for before uploading.
    setUploaderOpen(true)
    setUploads([])
    setTriedUpload(false)
    setPending(list.map((file) => ({ file, title: titleFromFilename(file.name), alt: '', image: file.type.startsWith('image/') })))
  }

  const pendingProblems = (p: Pending) => ({
    title: titleProblem(p.title),
    alt: p.image ? altProblem(p.alt, p.file.name) : null,
  })
  const pendingReady = pending.every((p) => {
    const e = pendingProblems(p)
    return !e.title && !e.alt
  })

  /** `name`, or "name-1.ext", "name-2.ext" … when a Media item already has that file name. */
  const freeName = async (name: string) => {
    const taken = async (n: string) => {
      const r = await fetch(`${api}?where[filename][equals]=${encodeURIComponent(n)}&limit=1&depth=0&select[id]=true`, { credentials: 'include' })
        .then((x) => (x.ok ? x.json() : null))
        .catch(() => null)
      return Boolean(r?.totalDocs)
    }
    if (!(await taken(name))) return name
    const dot = name.lastIndexOf('.')
    const base = dot > 0 ? name.slice(0, dot) : name
    const ext = dot > 0 ? name.slice(dot) : ''
    for (let n = 1; n < 200; n++) {
      const candidate = `${base}-${n}${ext}`
      if (!(await taken(candidate))) return candidate
    }
    return name
  }

  const sendUploads = async () => {
    setTriedUpload(true)
    if (!pending.length || !pendingReady) return
    const list = pending
    setPending([])
    setUploads(list.map((p) => ({ name: p.file.name, state: 'uploading' })))
    let ok = 0
    let lastUploaded: MediaItem | null = null
    for (let i = 0; i < list.length; i++) {
      const { file, title, alt, image } = list[i]
      const form = new FormData()
      form.append('_payload', JSON.stringify(image ? { title: title.trim(), alt: alt.trim() } : { title: title.trim() }))
      try {
        const handler = getUploadHandler({ collectionSlug: 'media' })
        // SVG / XML are always checked on the server (Payload refuses them as client uploads).
        if (typeof handler === 'function' && !uploadRequiresServerValidation({ allowRestrictedFileTypes: false, filename: file.name, mimeType: file.type })) {
          // As the server does for normal uploads (Media.ts renameIfTaken): a taken name gets "-1", "-2" …
          // before the file is stored, since a stored client upload keeps its name.
          const name = await freeName(file.name)
          const toSend = name === file.name ? file : new File([file], name, { type: file.type, lastModified: file.lastModified })
          let filename = toSend.name
          const clientUploadContext = await handler({ file: toSend, updateFilename: (v) => (filename = v) })
          // Payload then creates the Media item from the stored file (as its own upload form does).
          form.append('file', JSON.stringify({ clientUploadContext, collectionSlug: 'media', filename, mimeType: toSend.type, size: toSend.size }))
        } else {
          form.append('file', file)
        }
        const res = await fetch(api, { method: 'POST', credentials: 'include', body: form })
        const body = (await res.json().catch(() => ({}))) as {
          errors?: { message: string; data?: { errors?: { message: string }[] } }[]
          doc?: Parameters<typeof toMediaItem>[0]
        }
        if (!res.ok || body.errors?.length) {
          const msg = body.errors?.[0]?.data?.errors?.map((e) => e.message).join(' ') || body.errors?.map((e) => e.message).join(' ')
          throw new Error(msg || 'Upload failed.')
        }
        if (body.doc) lastUploaded = toMediaItem(body.doc)
        ok++
        setUploads((prev) => prev.map((u, j) => (j === i ? { ...u, state: 'done' } : u)))
      } catch (e) {
        setUploads((prev) =>
          prev.map((u, j) => (j === i ? { ...u, state: 'error', message: e instanceof Error ? e.message : 'Upload failed.' } : u)),
        )
      }
    }
    if (ok) {
      setNotice({ kind: 'success', text: `${ok} ${ok === 1 ? 'file' : 'files'} uploaded.` })
      if (picker) {
        // Back to the library with the new file selected, ready to confirm.
        await reload(filters)
        setPickerTab('library')
        if (lastUploaded) setPicked(lastUploaded)
      } else router.refresh()
    }
  }

  // --- Bulk select + delete ---
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const deleteSelected = async () => {
    const ids = [...selected]
    if (!ids.length) return
    if (!window.confirm(`You are about to permanently delete ${ids.length} ${ids.length === 1 ? 'item' : 'items'} from your site. This cannot be undone.`)) return
    setBusy(true)
    const params = new URLSearchParams()
    ids.forEach((id, i) => params.set(`where[id][in][${i}]`, id))
    try {
      const res = await fetch(`${api}?${params}`, { method: 'DELETE', credentials: 'include' })
      const body = (await res.json().catch(() => ({}))) as { errors?: { message: string }[] }
      if (!res.ok || body.errors?.length) throw new Error(body.errors?.map((e) => e.message).join(' ') || 'Delete failed.')
      setNotice({ kind: 'success', text: `${ids.length} ${ids.length === 1 ? 'item' : 'items'} permanently deleted.` })
      setBulk(false)
      router.refresh()
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Delete failed.' })
    } finally {
      setBusy(false)
    }
  }

  /** Picker: hands the file to the field / editor that opened the library. */
  const choose = (item: MediaItem) => {
    const id = /^\d+$/.test(item.id) ? Number(item.id) : item.id
    drawer.onSelect?.({ collectionSlug: 'media', doc: { ...item, id }, docID: String(item.id) })
  }

  const openItem = (item: MediaItem) => {
    if (picker) return setPicked(item)
    if (bulk) toggle(item.id)
    else setOpenIndex(items.findIndex((i) => i.id === item.id))
  }

  /** Delete permanently from Attachment details, then show the next item (or close). */
  const deleteOne = async (item: MediaItem) => {
    if (!window.confirm(`You are about to permanently delete "${item.title}" from your site. This cannot be undone.`)) return
    try {
      const res = await fetch(`${api}/${item.id}`, { method: 'DELETE', credentials: 'include' })
      const body = (await res.json().catch(() => ({}))) as { errors?: { message: string }[] }
      if (!res.ok || body.errors?.length) throw new Error(body.errors?.map((e) => e.message).join(' ') || 'Delete failed.')
      const index = items.findIndex((i) => i.id === item.id)
      const rest = items.filter((i) => i.id !== item.id)
      setItems(rest)
      setOpenIndex(rest.length ? Math.min(index, rest.length - 1) : null)
      setNotice({ kind: 'success', text: `"${item.title}" permanently deleted.` })
      router.refresh()
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Delete failed.' })
    }
  }

  const openItemData = openIndex !== null ? items[openIndex] : undefined

  const uploader = (
        <div
          className={`${cls}__uploader${dragging ? ` ${cls}__uploader--drag` : ''}`}
          onDragLeave={() => setDragging(false)}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void uploadFiles(e.dataTransfer.files)
          }}
        >
          <button aria-label="Close uploader" className={`${cls}__uploader-close`} onClick={() => setUploaderOpen(false)} type="button">
            ×
          </button>
          <p className={`${cls}__uploader-title`}>Drop files to upload</p>
          <p>or</p>
          <button className={`${cls}__button`} onClick={() => fileInput.current?.click()} type="button">
            Select Files
          </button>
          <input
            accept={
              pdfOnly
                ? 'application/pdf'
                : 'image/*,video/*,audio/*,application/pdf,application/json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.csv,.txt'
            }
            hidden
            multiple
            onChange={(e) => {
              if (e.target.files) void uploadFiles(e.target.files)
              e.target.value = ''
            }}
            ref={fileInput}
            type="file"
          />
          <p className={`${cls}__uploader-note`}>{pdfOnly ? 'This field takes PDF files only.' : 'Images, videos, audio, PDF and Office documents (Word, Excel, PowerPoint), CSV, TXT and ZIP files.'}</p>
          {data.limits.length ? (
            <p className={`${cls}__uploader-note`}>
              Maximum upload file size: {data.limits.join(' · ')}
              {data.bypassLimits ? ' (these limits do not apply to you)' : ''}
            </p>
          ) : null}
          {pending.length ? (
            <div className={`${cls}__pending`}>
              <p className={`${cls}__pending-title`}>
                Add a title{pending.some((p) => p.image) ? ' and alt text' : ''} before uploading
              </p>
              <p className={`${cls}__uploader-note`}>
                Alt text describes what the image shows, for screen readers and search engines, e.g. “Kanerika team at the
                Microsoft AI summit”. It cannot be the file name.
              </p>
              {pending.map((p, i) => {
                const e = pendingProblems(p)
                const set = (patch: Partial<Pending>) => setPending((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)))
                return (
                  <div className={`${cls}__pending-row`} key={`${p.file.name}-${i}`}>
                    <div className={`${cls}__pending-file`}>
                      <strong>{p.file.name}</strong>
                      <span>{formatSize(p.file.size)}</span>
                      <button
                        className={`${cls}__link`}
                        onClick={() => setPending((prev) => prev.filter((_, j) => j !== i))}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                    <label>
                      Title <span aria-hidden="true">*</span>
                      <input onChange={(ev) => set({ title: ev.target.value })} required type="text" value={p.title} />
                      {triedUpload && e.title ? <span className={`${cls}__field-error`}>{e.title}</span> : null}
                    </label>
                    {p.image ? (
                      <label>
                        Alternative Text <span aria-hidden="true">*</span>
                        <textarea
                          onChange={(ev) => set({ alt: ev.target.value })}
                          placeholder="Describe what the image shows"
                          required
                          rows={2}
                          value={p.alt}
                        />
                        {triedUpload && e.alt ? <span className={`${cls}__field-error`}>{e.alt}</span> : null}
                      </label>
                    ) : null}
                  </div>
                )
              })}
              <div className={`${cls}__pending-actions`}>
                <button className={`${cls}__button ${cls}__button--primary`} onClick={() => void sendUploads()} type="button">
                  Upload {pending.length} {pending.length === 1 ? 'file' : 'files'}
                </button>
                <button className={`${cls}__button`} onClick={() => setPending([])} type="button">
                  Cancel
                </button>
                {triedUpload && !pendingReady ? (
                  <span className={`${cls}__field-error`}>Fill in the highlighted fields first.</span>
                ) : null}
              </div>
            </div>
          ) : null}
          {uploads.length ? (
            <ul className={`${cls}__uploads`}>
              {uploads.map((u, i) => (
                <li className={`${cls}__upload ${cls}__upload--${u.state}`} key={`${u.name}-${i}`}>
                  <span>{u.name}</span>
                  <span>{u.state === 'uploading' ? 'Uploading…' : u.state === 'done' ? 'Done' : u.message}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
  )

  if (picker) {
    return (
      <PickerLayout
        canCreate={data.canCreate}
        close={() => {
          if (drawer.drawerSlug) closeModal(drawer.drawerSlug)
          else [...document.querySelectorAll<HTMLButtonElement>('.drawer--is-open .drawer__close')].pop()?.click()
        }}
        confirm={(item) => {
          const chosen = item ?? picked
          if (chosen) choose(chosen)
        }}
        filters={filters}
        go={go}
        hasMore={hasMore}
        items={items}
        loadMore={loadMore}
        loadingMore={loadingMore}
        months={data.months}
        notice={notice}
        onNoticeClose={() => setNotice(null)}
        onPick={setPicked}
        onSaved={(item) => {
          setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)))
          setPicked(item)
        }}
        picked={picked}
        setTab={setPickerTab}
        tab={pickerTab}
        totalDocs={totalDocs}
        uploader={uploader}
        api={api}
      />
    )
  }

  return (
    <Gutter className={cls}>
      <div className={`${cls}__head`}>
        <h1>Media Library</h1>
        {data.canCreate ? (
          <button className={`${cls}__button`} onClick={() => setUploaderOpen((v) => !v)} type="button">
            Add Media File
          </button>
        ) : null}
      </div>

      {notice ? (
        <div className={`${cls}__notice ${cls}__notice--${notice.kind}`} role="status">
          <p>{notice.text}</p>
          <button aria-label="Dismiss" onClick={() => setNotice(null)} type="button">
            ×
          </button>
        </div>
      ) : null}

      {uploaderOpen && data.canCreate ? uploader : null}

      <div className={`${cls}__toolbar`}>
        <div className={`${cls}__toolbar-left`}>
          <div className={`${cls}__views`} role="group" aria-label="View mode">
            <button
              aria-label="List view"
              aria-pressed={filters.mode === 'list'}
              className={`${cls}__view${filters.mode === 'list' ? ` ${cls}__view--on` : ''}`}
              onClick={() => go({ mode: 'list' })}
              type="button"
            >
              <svg aria-hidden="true" height="22" viewBox="0 0 20 20" width="22">
                <path d="M2 4h16v2H2zm0 5h16v2H2zm0 5h16v2H2z" fill="currentColor" />
              </svg>
            </button>
            <button
              aria-label="Grid view"
              aria-pressed={filters.mode === 'grid'}
              className={`${cls}__view${filters.mode === 'grid' ? ` ${cls}__view--on` : ''}`}
              onClick={() => go({ mode: 'grid' })}
              type="button"
            >
              <svg aria-hidden="true" height="22" viewBox="0 0 20 20" width="22">
                <path d="M2 2h7v7H2zm9 0h7v7h-7zM2 11h7v7H2zm9 0h7v7h-7z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </button>
          </div>

          {bulk ? (
            <>
              <button
                className={`${cls}__button ${cls}__button--danger`}
                disabled={busy || selected.size === 0}
                onClick={deleteSelected}
                type="button"
              >
                Delete permanently{selected.size ? ` (${selected.size})` : ''}
              </button>
              <button
                className={`${cls}__button`}
                onClick={() => {
                  setBulk(false)
                  setSelected(new Set())
                }}
                type="button"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <select aria-label="Filter by type" onChange={(e) => go({ type: e.target.value as MediaFilters['type'] })} value={filters.type}>
                {TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select aria-label="Filter by date" onChange={(e) => go({ m: e.target.value })} value={filters.m}>
                <option value="">All dates</option>
                {data.months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              {data.canDelete && !picker ? (
                <button className={`${cls}__button`} onClick={() => setBulk(true)} type="button">
                  Bulk select
                </button>
              ) : null}
            </>
          )}
        </div>

        <form
          className={`${cls}__search`}
          onSubmit={(e) => {
            e.preventDefault()
            go({ s: String(new FormData(e.currentTarget).get('s') ?? '').trim() })
          }}
          role="search"
        >
          <label htmlFor={`${cls}-search`}>Search media</label>
          <input defaultValue={filters.s} id={`${cls}-search`} key={filters.s} name="s" type="search" />
        </form>
      </div>

      {items.length === 0 ? (
        <p className={`${cls}__empty`}>No media items found.</p>
      ) : filters.mode === 'grid' ? (
        <ul className={`${cls}__grid${bulk ? ` ${cls}__grid--bulk` : ''}`}>
          {items.map((item) => {
            const isSelected = selected.has(item.id)
            return (
              <li key={item.id}>
                <button
                  aria-label={bulk ? `Select ${item.title}` : `Edit ${item.title}`}
                  aria-pressed={bulk ? isSelected : undefined}
                  className={`${cls}__tile${isSelected ? ` ${cls}__tile--selected` : ''}`}
                  onClick={() => openItem(item)}
                  title={item.filename}
                  type="button"
                >
                  {item.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt="" loading="lazy" src={item.thumb} />
                  ) : (
                    <span className={`${cls}__file`}>
                      <svg aria-hidden="true" height="44" viewBox="0 0 24 24" width="44">
                        <path d="M6 2h8l5 5v15H6z" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M14 2v5h5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                      <span>{extLabel(item)}</span>
                    </span>
                  )}
                  <span className={`${cls}__tile-title`}>{item.title}</span>
                  {bulk ? <span aria-hidden="true" className={`${cls}__check`}>✓</span> : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className={`${cls}__table-wrap`}>
          <table className={`${cls}__table`}>
            <thead>
              <tr>
                {bulk ? <th className={`${cls}__col-check`} scope="col" /> : null}
                <th scope="col">File</th>
                <th scope="col">Alt text</th>
                <th scope="col">Type</th>
                <th scope="col">Size</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr className={selected.has(item.id) ? `${cls}__row--selected` : undefined} key={item.id}>
                  {bulk ? (
                    <td className={`${cls}__col-check`}>
                      <input aria-label={`Select ${item.title}`} checked={selected.has(item.id)} onChange={() => toggle(item.id)} type="checkbox" />
                    </td>
                  ) : null}
                  <td>
                    <div className={`${cls}__file-cell`}>
                      {item.thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img alt="" loading="lazy" src={item.thumb} />
                      ) : (
                        <span className={`${cls}__file-chip`}>{extLabel(item)}</span>
                      )}
                      <div>
                        {picker ? (
                          <button className={`${cls}__pick`} onClick={() => setPicked(item)} type="button">
                            <strong>{item.title}</strong>
                          </button>
                        ) : (
                          <Link href={`${data.editBase}/${item.id}`} prefetch={false}>
                            <strong>{item.title}</strong>
                          </Link>
                        )}
                        <span className={`${cls}__muted`}>{item.filename}</span>
                      </div>
                    </div>
                  </td>
                  <td>{item.alt || <span className={`${cls}__warn`}>Missing</span>}</td>
                  <td>{item.mimeType}</td>
                  <td>{formatSize(item.filesize)}</td>
                  <td><LocalTime format="date" iso={item.createdAt} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={`${cls}__footer`}>
        <p>
          Showing {items.length.toLocaleString('en-US')} of {data.totalDocs.toLocaleString('en-US')} media items
        </p>
        {hasMore ? (
          <button className={`${cls}__button ${cls}__button--primary`} disabled={loadingMore} onClick={loadMore} type="button">
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        ) : null}
      </div>
      {openItemData ? (
        <AttachmentDetails
          api={api}
          canDelete={data.canDelete}
          canUpdate={data.canUpdate}
          editHref={data.editBase}
          hasNext={openIndex! < items.length - 1}
          hasPrev={openIndex! > 0}
          item={openItemData}
          onClose={() => setOpenIndex(null)}
          onDelete={deleteOne}
          onNext={() => setOpenIndex((i) => (i === null ? i : Math.min(i + 1, items.length - 1)))}
          onPrev={() => setOpenIndex((i) => (i === null ? i : Math.max(i - 1, 0)))}
          onSaved={(next) => setItems((prev) => prev.map((i) => (i.id === next.id ? next : i)))}
          usersBase={data.usersBase}
        />
      ) : null}
    </Gutter>
  )
}
