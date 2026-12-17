/**
 * WordPress Media Library (upload.php): filters, query building and item shape.
 * No Payload runtime imports: used by the server view and its client part.
 */

export type MediaType = 'all' | 'image' | 'video' | 'audio' | 'document'
export type MediaView = 'grid' | 'list'

export type MediaFilters = {
  type: MediaType
  /** Upload month, "YYYYMM". */
  m: string
  s: string
  mode: MediaView
}

/** WordPress loads 80 items at a time in the grid. */
export const PAGE_SIZE = 80

export const TYPE_OPTIONS: { value: MediaType; label: string }[] = [
  { value: 'all', label: 'All media items' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Video' },
  { value: 'audio', label: 'Audio' },
  { value: 'document', label: 'Documents' },
]

type Params = Record<string, string | string[] | undefined> | undefined
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export const parseFilters = (params: Params): MediaFilters => {
  const p = params ?? {}
  const type = one(p.attachment_type) as MediaType
  return {
    type: TYPE_OPTIONS.some((o) => o.value === type) ? type : 'all',
    m: /^\d{6}$/.test(one(p.m)) ? one(p.m) : '',
    s: one(p.s).trim(),
    mode: one(p.mode) === 'list' ? 'list' : 'grid',
  }
}

export const filtersToSearch = (f: MediaFilters): string => {
  const out = new URLSearchParams()
  if (f.mode === 'list') out.set('mode', 'list')
  if (f.type !== 'all') out.set('attachment_type', f.type)
  if (f.m) out.set('m', f.m)
  if (f.s) out.set('s', f.s)
  const s = out.toString()
  return s ? `?${s}` : ''
}

type WhereLike = Record<string, unknown>

/** Payload `where` for the filters (same shape for the Local API and the REST API). */
export const filtersToWhere = (f: MediaFilters): WhereLike => {
  const and: WhereLike[] = []
  if (f.type === 'image') and.push({ mimeType: { like: 'image/' } })
  if (f.type === 'video') and.push({ mimeType: { like: 'video/' } })
  if (f.type === 'audio') and.push({ mimeType: { like: 'audio/' } })
  // Documents: PDF, Office files, ZIP, CSV, TXT; not JSON (animation / data files used by the site's code).
  if (f.type === 'document')
    and.push({ or: [{ mimeType: { like: 'application/' } }, { mimeType: { like: 'text/' } }] }, { mimeType: { not_equals: 'application/json' } })
  if (f.s)
    and.push({
      or: [{ title: { like: f.s } }, { alt: { like: f.s } }, { filename: { like: f.s } }, { caption: { like: f.s } }, { description: { like: f.s } }],
    })
  if (f.m) {
    const y = Number(f.m.slice(0, 4))
    const mo = Number(f.m.slice(4)) - 1
    and.push({
      createdAt: {
        greater_than_equal: new Date(Date.UTC(y, mo, 1)).toISOString(),
        less_than: new Date(Date.UTC(y, mo + 1, 1)).toISOString(),
      },
    })
  }
  return and.length ? { and } : {}
}

/** Nested object -> REST query parameters, e.g. where[and][0][mimeType][like]=image/ */
export const toQueryParams = (value: unknown, prefix: string, out = new URLSearchParams()): URLSearchParams => {
  if (value === null || value === undefined) return out
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) toQueryParams(v, `${prefix}[${k}]`, out)
  } else {
    out.set(prefix, String(value))
  }
  return out
}

import { titleFromFilename } from '../../../lib/admin/mediaText'

/** One media item as the grid, the list and Attachment details need it. */
export type MediaItem = {
  id: string
  /** Shown on the tile: Title, else alt text, else the file name. */
  title: string
  /** The editable Title field (may be empty). */
  titleField: string
  caption: string
  description: string
  uploadedBy: { id: string; name: string } | null
  filename: string
  alt: string
  mimeType: string
  /** Small image for the tile, or null for files without a preview (PDF, video). */
  thumb: string | null
  url: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
  createdAt: string
  /** Last change: added to preview addresses so a replaced file shows at once (same file name). */
  updatedAt: string
}

type RawMedia = {
  id: number | string
  filename?: string | null
  alt?: string | null
  title?: string | null
  caption?: string | null
  description?: string | null
  uploadedBy?: number | string | { id: number | string; name?: string | null; email?: string | null } | null
  mimeType?: string | null
  url?: string | null
  width?: number | null
  height?: number | null
  filesize?: number | null
  createdAt?: string
  updatedAt?: string
  sizes?: Record<string, { url?: string | null } | undefined> | null
}

export { titleFromFilename }

export const toMediaItem = (doc: RawMedia): MediaItem => {
  const mime = doc.mimeType ?? ''
  const filename = doc.filename ?? ''
  const isImage = mime.startsWith('image/')
  const uploader = doc.uploadedBy
  const thumb = isImage ? (doc.sizes?.thumbnail?.url ?? doc.sizes?.medium?.url ?? doc.url ?? null) : null
  return {
    id: String(doc.id),
    title: doc.title?.trim() || doc.alt?.trim() || titleFromFilename(filename) || `#${doc.id}`,
    titleField: doc.title ?? '',
    caption: doc.caption ?? '',
    description: doc.description ?? '',
    uploadedBy:
      uploader && typeof uploader === 'object'
        ? { id: String(uploader.id), name: uploader.name || uploader.email || `#${uploader.id}` }
        : null,
    filename,
    alt: doc.alt ?? '',
    mimeType: mime,
    thumb: thumb && doc.updatedAt ? versioned(thumb, doc.updatedAt) : thumb,
    url: doc.url ?? null,
    width: doc.width,
    height: doc.height,
    filesize: doc.filesize,
    createdAt: doc.createdAt ?? '',
    updatedAt: doc.updatedAt ?? '',
  }
}

/** A file address with "?v=<last change>", so the browser does not show a replaced file's old copy. */
export const versioned = (url: string, updatedAt: string) =>
  updatedAt ? `${url}${url.includes('?') ? '&' : '?'}v=${encodeURIComponent(updatedAt)}` : url

export type MediaData = {
  baseHref: string
  editBase: string
  /** Admin URL of the Users list, for the "Uploaded by" link. */
  usersBase: string
  filters: MediaFilters
  items: MediaItem[]
  totalDocs: number
  hasMore: boolean
  months: { value: string; label: string }[]
  canCreate: boolean
  canDelete: boolean
  /** May edit files (titles, alt text) and replace them: administrators, editors, SEO team. */
  canUpdate: boolean
  /** Upload limits from Media Settings, e.g. "PNG: 2 MB". Empty: none set. */
  limits: string[]
  /** The user may skip the limits (Media Settings > Allowed to bypass). */
  bypassLimits: boolean
}
