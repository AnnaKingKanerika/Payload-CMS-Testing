import type {
  CollectionAfterReadHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  CollectionSlug,
  Field,
  PayloadRequest,
} from 'payload'

import { readFile } from 'fs/promises'
import { sql } from '@payloadcms/db-postgres'
import { APIError } from 'payload'

import { editorsOnly, isEditorOrAdmin, loggedIn, mediaEditors } from '../access'
import { originUrl } from '../lib/mediaFallback'
import { wpIdField } from '../fields/shared'
import { altFromFilename, altProblem, titleFromFilename, titleProblem } from '../lib/admin/mediaText'
import {
  canBypass,
  formatMB,
  limitFor,
  MEDIA_SETTINGS_SLUG,
  type MediaSettingsDoc,
} from '../lib/admin/uploadLimits'

/**
 * Media > Media Settings: blocks an upload that is larger than the limit for its file type,
 * unless the user's role or the user is listed under "Allowed to bypass these limits".
 * Runs on every upload (admin, Media Library, REST API), before anything is stored.
 */
const enforceUploadLimits: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = req.file
  if (!file) return args

  const settings = (await req.payload
    .findGlobal({ slug: MEDIA_SETTINGS_SLUG, depth: 0, overrideAccess: true, req })
    .catch(() => null)) as MediaSettingsDoc | null

  if (canBypass(settings, req.user as { id?: number | string; role?: string | null } | null)) return args

  const limit = limitFor(settings, file.mimetype)
  if (limit && file.size > limit.bytes) {
    throw new APIError(
      `“${file.name}” is ${formatMB(file.size)}. The upload limit for ${limit.label} files is ${formatMB(limit.bytes)} (Media > Media Settings).`,
      413,
      null,
      true,
    )
  }
  return args
}

/**
 * A file name that is already taken gets "-1" (then "-2" …) added, before Payload's own check:
 * Payload treats a number at the end as a counter and bumps it, which turned
 * "Microsoft-Fabric-for-2026.webp" into "…-2027", "…-2028" on each re-upload.
 */
const renameIfTaken: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = req.file
  if (!file?.name) return args
  // Sent straight to Vercel Blob by the browser (client upload): the file is already stored under
  // this name (made unique before the upload, MediaLibrary/MediaClient.tsx), so it must keep it.
  if ((file as { clientUploadContext?: unknown }).clientUploadContext) return args
  const self = operation === 'update' ? (args as { id?: number | string }).id : undefined
  const taken = async (filename: string) => {
    const { docs } = await req.payload.find({
      collection: 'media',
      where: { filename: { equals: filename } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
    })
    return docs.length > 0 && String(docs[0].id) !== String(self)
  }
  if (!(await taken(file.name))) return args
  const dot = file.name.lastIndexOf('.')
  const base = dot > 0 ? file.name.slice(0, dot) : file.name
  const ext = dot > 0 ? file.name.slice(dot) : ''
  for (let n = 1; n < 1000; n++) {
    const candidate = `${base}-${n}${ext}`
    if (!(await taken(candidate))) {
      file.name = candidate
      break
    }
  }
  return args
}

/**
 * File addresses without a trailing slash. Payload adds "/" to every URL it builds when the site
 * uses trailing slashes (next.config trailingSlash), which suits pages but not files
 * ("/api/media/file/photo.jpg/"). Applied to the file and every image size.
 */
const fileUrlsWithoutSlash: CollectionAfterReadHook = ({ doc }) => {
  const strip = (u: unknown) => (typeof u === 'string' && /\.[a-z0-9]{2,5}\/$/i.test(u) ? u.slice(0, -1) : u)
  // MEDIA_FROM_ORIGIN=1 (set on Vercel while imported images are not in its storage): files copied
  // from kanerika.com link straight to their original there, instead of going through
  // /api/media/file/… and its redirect (src/lib/mediaFallback.ts), one request less per image.
  // Files uploaded in the CMS have no original and keep their own address.
  const fromOrigin = process.env.MEDIA_FROM_ORIGIN === '1'
  const address = (u: unknown, filename: unknown) =>
    (fromOrigin && typeof filename === 'string' && filename && originUrl(filename)) || strip(u)
  if (doc?.url) doc.url = address(doc.url, doc.filename)
  if (doc?.thumbnailURL) doc.thumbnailURL = address(doc.thumbnailURL, doc.sizes?.thumbnail?.filename)
  if (doc?.sizes && typeof doc.sizes === 'object') {
    for (const size of Object.values(doc.sizes as Record<string, { url?: unknown; filename?: unknown } | null>)) {
      if (size?.url) size.url = address(size.url, size.filename)
    }
  }
  return doc
}

/**
 * Import scripts (no signed-in user) get WordPress's defaults: a Title from the file name and, for
 * images, alt text from it (src/lib/admin/mediaText.ts). People uploading in the admin type both:
 * the Media Library uploader asks for them, and the fields below refuse an upload without them.
 */
const fillDefaults: CollectionBeforeValidateHook = ({ data, operation, req }) => {
  if (operation !== 'create' || !data || req.user) return data
  const filename = (data.filename as string | undefined) ?? req.file?.name ?? ''
  const mime = (data.mimeType as string | undefined) ?? req.file?.mimetype ?? ''
  if (!data.title?.trim?.() && filename) data.title = titleFromFilename(filename)
  if (mime.startsWith('image/') && !data.alt?.trim?.() && filename) data.alt = altFromFilename(filename)
  return data
}

/** Extensions of the document types allowed in `mimeTypes` below (checked by name, as the type a browser reports can be anything). */
const DOCUMENT_EXTENSIONS = new Set(['pdf', 'json', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'csv', 'txt'])
/** Never stored, whatever type the file claims: programs and pages a browser would run from our address. */
const BLOCKED_EXTENSIONS = new Set([
  'exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'pif', 'cpl', 'dll', 'jar', 'js', 'mjs', 'vbs', 'vbe', 'ws', 'wsf', 'ps1', 'sh',
  'hta', 'htm', 'html', 'xhtml', 'shtml', 'php', 'asp', 'aspx', 'jsp', 'xml', 'xsl', 'xslt', 'reg', 'lnk',
])

const extensionOf = (name: string) => (name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : '')

/** The uploaded file's text (SVG check): from memory, or from the temp file of a large / client upload. */
async function uploadText(file: NonNullable<PayloadRequest['file']>): Promise<string | null> {
  if (file.data?.length) return file.data.toString('utf8')
  if (file.tempFilePath) return readFile(file.tempFilePath, 'utf8').catch(() => null)
  return null
}

/** Active content in an SVG: scripts, event attributes (onload=…), javascript: links, embedded HTML. */
export const unsafeSvgReason = (svg: string): string | null => {
  if (/<\s*script[\s>/]/i.test(svg)) return 'a <script> tag'
  if (/<\s*foreignObject[\s>/]/i.test(svg)) return 'a <foreignObject> (embedded HTML)'
  if (/[\s"'/]on[a-z]+\s*=/i.test(svg)) return 'an on…= event attribute'
  if (/j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t\s*:/i.test(svg) || /&#x?0*(106|6a);?\s*a\s*v\s*a/i.test(svg)) return 'a javascript: link'
  return null
}

/**
 * File safety, before anything is stored (admin, Media Library, REST API):
 *  - SVG: only administrators and editors may upload one, and it may hold no scripts, event
 *    attributes, javascript: links or <foreignObject> (an SVG opened from our address runs them).
 *  - Documents (application/…, text/…): only the extensions listed in DOCUMENT_EXTENSIONS.
 *  - Program / web page extensions are refused for every type.
 * Import scripts (no signed-in user) may still bring SVGs, but the content check applies to them too.
 */
const checkFileSafety: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'create' && operation !== 'update') return args
  const file = req.file
  if (!file?.name) return args
  const ext = extensionOf(file.name)
  const mime = (file.mimetype || '').toLowerCase()

  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new APIError(`“${file.name}”: .${ext} files cannot be uploaded to the Media Library.`, 400, null, true)
  }

  const isSvg = ext === 'svg' || mime.startsWith('image/svg')
  if (isSvg) {
    if (req.user && !isEditorOrAdmin(req.user)) {
      throw new APIError('Only editors and administrators can upload SVG files. Upload a PNG or WebP instead, or ask an editor.', 403, null, true)
    }
    const text = await uploadText(file)
    if (text === null) throw new APIError(`“${file.name}” could not be read to check it. Please try again.`, 400, null, true)
    const reason = unsafeSvgReason(text)
    if (reason) {
      throw new APIError(`“${file.name}” was refused: the SVG contains ${reason}. Remove it (or export the SVG again without scripts) and upload it again.`, 400, null, true)
    }
    return args
  }

  if ((mime.startsWith('application/') || mime.startsWith('text/') || !mime) && !DOCUMENT_EXTENSIONS.has(ext)) {
    throw new APIError(
      `“${file.name}”: this file type cannot be uploaded. Allowed besides images, video and audio: PDF, Word, Excel, PowerPoint, CSV, TXT, ZIP and JSON.`,
      400,
      null,
      true,
    )
  }
  return args
}

// --- Delete safety: a file that is still used somewhere cannot be deleted ---

/** Content that is not searched for a file's use (the file list itself, logs, form answers, exports). */
const NOT_SEARCHED = new Set(['media', 'exports', 'imports', 'form-entries', 'form-submissions'])

/**
 * Names of upload fields inside rich text blocks (block library, Elementor layout widgets): stored
 * in the rich text JSON as "image": 123, so they are found with a pattern on that JSON.
 */
const BLOCK_UPLOAD_KEYS = [
  'image', 'images', 'imageMobile', 'file', 'photo', 'icon', 'poster', 'media', 'logo', 'logos', 'bannerImage',
  'featuredImage', 'defaultImage', 'siteIcon', 'author_profile_picture', 'background', 'backgroundImage', 'video', 'audio', 'pdf',
]

type Exec = { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> }

/**
 * The database, outside the delete's transaction: these are read-only searches, and a failed query
 * inside the transaction would abort the delete itself.
 */
const dbOf = (req: PayloadRequest): Exec | null => (req.payload.db as unknown as { drizzle?: Exec }).drizzle ?? null

/** JSON and text columns of every table, read once per server start. */
let columnsCache: Promise<Map<string, { json: string[]; text: string[] }>> | null = null
const tableColumns = (exec: Exec) => {
  columnsCache ??= exec
    .execute(
      sql`select table_name, column_name, data_type from information_schema.columns
          where table_schema = current_schema() and data_type in ('jsonb', 'json', 'text', 'character varying')`,
    )
    .then(({ rows }) => {
      const map = new Map<string, { json: string[]; text: string[] }>()
      for (const r of rows) {
        const table = String(r.table_name)
        const column = String(r.column_name)
        if (!/^[a-z0-9_]+$/.test(table) || !/^[a-z0-9_]+$/.test(column)) continue
        const entry = map.get(table) ?? { json: [], text: [] }
        if (String(r.data_type).startsWith('json')) entry.json.push(column)
        else entry.text.push(column)
        map.set(table, entry)
      }
      return map
    })
    .catch((e) => {
      columnsCache = null
      throw e
    })
  return columnsCache
}

/** Where-paths of the upload / relationship fields to Media in a collection (also inside groups, arrays and blocks). */
function mediaFieldPaths(fields: Field[], prefix = '', inBlocks = false): { path: string; inBlocks: boolean }[] {
  const out: { path: string; inBlocks: boolean }[] = []
  for (const f of fields) {
    if (f.type === 'tabs') {
      for (const tab of f.tabs) out.push(...mediaFieldPaths(tab.fields, 'name' in tab && tab.name ? `${prefix}${tab.name}.` : prefix, inBlocks))
      continue
    }
    if (f.type === 'row' || f.type === 'collapsible') {
      out.push(...mediaFieldPaths(f.fields, prefix, inBlocks))
      continue
    }
    const name = 'name' in f ? f.name : undefined
    if (f.type === 'group') out.push(...mediaFieldPaths(f.fields, name ? `${prefix}${name}.` : prefix, inBlocks))
    else if (f.type === 'array' && name) out.push(...mediaFieldPaths(f.fields, `${prefix}${name}.`, inBlocks))
    else if (f.type === 'blocks' && name) {
      for (const block of f.blocks ?? []) out.push(...mediaFieldPaths(block.fields, `${prefix}${name}.`, true))
    } else if ((f.type === 'upload' || f.type === 'relationship') && name) {
      const to = f.relationTo
      if (to === 'media') out.push({ path: `${prefix}${name}`, inBlocks })
    }
  }
  // The same path can come from several blocks.
  return out.filter((p, i) => out.findIndex((q) => q.path === p.path) === i)
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&')
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Up to `max` places (e.g. 'Posts “AI in Banking” (#123)') where a media file is used: its upload /
 * relationship fields (featured image, SEO image …), upload nodes and block fields in rich text,
 * and Elementor layouts or HTML that link to the file by name (/api/media/file/<name>, or the
 * kanerika.com address with the same name). Globals (site icon, SEO default image) too.
 */
export async function findMediaUsage(req: PayloadRequest, media: { id: number | string; filename?: string | null; sizes?: unknown }, max = 5): Promise<string[]> {
  const id = Number(media.id)
  const places: string[] = []
  const seen = new Set<string>()
  const add = (label: string) => {
    if (places.length < max && !seen.has(label)) {
      seen.add(label)
      places.push(label)
    }
  }

  const filenames = [
    media.filename,
    ...Object.values((media.sizes ?? {}) as Record<string, { filename?: string | null } | null>).map((s) => s?.filename),
  ].filter((n): n is string => typeof n === 'string' && n.length > 2)

  // "image": 123 / "logos": [4, 123] in block fields; "type": "upload", "value": 123 for rich text upload nodes (jsonb text form).
  const idRegex = Number.isFinite(id)
    ? `("(${BLOCK_UPLOAD_KEYS.map(escapeRegex).join('|')})": (${id}[,}]|\\[([0-9]+, )*${id}[],]))|("type": "upload", "value": ${id}[,}])`
    : null

  const exec = dbOf(req)
  const columns = exec ? await tableColumns(exec).catch(() => null) : null
  const tableNames = (req.payload.db as unknown as { tableNameMap?: Map<string, string> }).tableNameMap

  for (const slug of Object.keys(req.payload.collections)) {
    if (places.length >= max) break
    if (NOT_SEARCHED.has(slug) || slug.startsWith('payload-')) continue
    const config = req.payload.collections[slug as CollectionSlug].config
    const plural = typeof config.labels?.plural === 'string' ? config.labels.plural : slug
    const titleField = config.admin?.useAsTitle && config.admin.useAsTitle !== 'id' ? config.admin.useAsTitle : null
    const label = (doc: Record<string, unknown>) => {
      const title = titleField ? doc[titleField] : null
      return typeof title === 'string' && title.trim() ? `${plural} “${title.trim().slice(0, 80)}” (#${doc.id})` : `${plural} #${doc.id}`
    }
    const ids = new Set<string>()

    // 1. Upload / relationship fields (Payload query: also finds them inside arrays and blocks).
    const paths = mediaFieldPaths(config.fields)
    for (const group of [paths.filter((p) => !p.inBlocks), paths.filter((p) => p.inBlocks)]) {
      if (!group.length || ids.size >= max) continue
      try {
        const { docs } = await req.payload.find({
          collection: slug as CollectionSlug,
          where: { or: group.map((p) => ({ [p.path]: { equals: id } })) },
          depth: 0,
          limit: max,
          overrideAccess: true,
          draft: true,
          // No req: outside the delete's transaction (see dbOf).
          ...(titleField ? { select: { [titleField]: true } as never } : {}),
        })
        for (const doc of docs as unknown as Record<string, unknown>[]) {
          ids.add(String(doc.id))
          add(label(doc))
        }
      } catch {
        // A path the database cannot query (e.g. a block layout it stores differently): the text search below still runs.
      }
    }

    // 2. Rich text, Elementor layouts and HTML / URL fields of the collection's own table.
    const table = tableNames?.get(slug.replace(/-/g, '_')) ?? slug.replace(/-/g, '_')
    const cols = columns?.get(table)
    if (!exec || !cols || !/^[a-z0-9_]+$/.test(table) || places.length >= max) continue
    const conditions: ReturnType<typeof sql>[] = []
    if (idRegex) for (const c of cols.json) conditions.push(sql`${sql.raw(`"${c}"`)}::text ~ ${idRegex}`)
    for (const name of filenames) {
      const like = `%/${escapeLike(name)}%`
      for (const c of [...cols.json, ...cols.text]) conditions.push(sql`${sql.raw(`"${c}"`)}::text like ${like}`)
    }
    if (!conditions.length) continue
    try {
      const titleColumn = titleField && /^[a-zA-Z0-9_]+$/.test(titleField) ? titleField.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`) : null
      const selectTitle = titleColumn && cols.text.includes(titleColumn) ? sql.raw(`, "${titleColumn}" as title`) : sql.raw('')
      const { rows } = await exec.execute(
        sql`select id${selectTitle} from ${sql.raw(`"${table}"`)} where ${sql.join(conditions, sql.raw(' or '))} limit ${max}`,
      )
      for (const row of rows) {
        if (ids.has(String(row.id))) continue
        add(label(titleField ? { id: row.id, [titleField]: row.title } : { id: row.id }))
      }
    } catch (e) {
      req.payload.logger.warn({ msg: `Media usage check: ${table} could not be searched`, err: e })
    }
  }

  // 3. Settings (site icon, SEO default image …).
  if (places.length < max) {
    const idInValue = new RegExp(`(^|[\\[,])${id}([\\],]|$)`)
    for (const g of req.payload.config.globals) {
      if (places.length >= max) break
      const paths = mediaFieldPaths(g.fields)
      const doc = (await req.payload.findGlobal({ slug: g.slug as never, depth: 0, overrideAccess: true }).catch(() => null)) as Record<string, unknown> | null
      if (!doc) continue
      // The value at each Media field's path (arrays give a list), as JSON: "12", "[3,12]".
      const byField = paths.some((p) => {
        let v: unknown = doc
        for (const part of p.path.split('.')) {
          v = Array.isArray(v) ? v.flatMap((x) => (x as Record<string, unknown> | null)?.[part] ?? []) : (v as Record<string, unknown> | null)?.[part]
        }
        return idInValue.test(JSON.stringify(v ?? null))
      })
      const json = JSON.stringify(doc)
      if (byField || filenames.some((n) => json.includes(`/${n}`))) add(`Settings → ${typeof g.label === 'string' ? g.label : g.slug}`)
    }
  }
  return places
}

/**
 * Deleting a file that pages still show would break them (WordPress lets it happen; we do not).
 * Refused with the places it is used (up to 5). Scripts (no signed-in user) and
 * `context.skipMediaUsageCheck` skip the check.
 */
const refuseDeleteWhenUsed: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (!req.user || req.context?.skipMediaUsageCheck) return
  const media = (await req.payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true, req }).catch(() => null)) as {
    id: number | string
    filename?: string | null
    sizes?: unknown
  } | null
  if (!media) return
  const places = await findMediaUsage(req, media, 5)
  if (!places.length) return
  throw new APIError(
    `“${media.filename ?? `#${id}`}” cannot be deleted: it is still used in ${places.join('; ')}${places.length >= 5 ? ' and maybe more' : ''}. Remove or replace it there first.`,
    409,
    null,
    true,
  )
}

/** "Uploaded by" in Attachment details: the user who uploaded the file. */
const setUploader: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'create' && req.user && !data.uploadedBy) data.uploadedBy = req.user.id
  return data
}

/** WordPress media library. Every file needs a title; images also need alt text (fields below). */
export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Media',
    defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'],
    // WordPress-style Media Library (grid, filters, bulk select, drag-and-drop upload).
    components: {
      views: {
        list: { Component: '/components/admin/MediaLibrary#MediaLibrary' },
      },
    },
  },
  access: {
    read: () => true,
    create: loggedIn,
    // Administrators and editors: every file. Authors / SEO team: only the files they uploaded
    // ("Uploaded by"); imported files have no uploader, so only editors change or delete them.
    // Authors upload only; editing (titles, alt text) is for editors, admins and the SEO team,
    // deleting for editors and admins (the user's decision, 17 Dec).
    update: mediaEditors,
    delete: editorsOnly,
  },
  hooks: {
    beforeOperation: [checkFileSafety, enforceUploadLimits, renameIfTaken],
    afterRead: [fileUrlsWithoutSlash],
    beforeValidate: [fillDefaults],
    beforeChange: [setUploader],
    beforeDelete: [refuseDeleteWhenUsed],
  },
  // Media folders (like WordPress's FileBird): Payload's own folders, browsed at Media → Browse by folder.
  folders: true,
  upload: {
    // Without Vercel Blob, files go to ./media; MEDIA_DIR sends a script's files elsewhere (a
    // production import run while Blob is unavailable must not mix its files with local ones).
    ...(process.env.MEDIA_DIR ? { staticDir: process.env.MEDIA_DIR } : {}),
    // All image and video formats; their size limits are set in Media > Media Settings.
    // audio/*: the Audio and Playlist blocks of the editor. Documents: PDF, JSON, Word, Excel,
    // PowerPoint, ZIP, CSV and TXT (old .doc / .xls / .ppt are detected as application/x-cfb; the
    // extension is checked in checkFileSafety, so other files of that kind, e.g. .msi, are refused).
    // SVG (image/svg+xml) is checked for scripts and limited to editors in checkFileSafety.
    mimeTypes: [
      'image/*',
      'video/*',
      'audio/*',
      'application/pdf',
      'application/json',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/x-cfb',
      'application/zip',
      'application/x-zip-compressed',
      'text/csv',
      'text/plain',
    ],
    imageSizes: [
      { name: 'thumbnail', width: 300 },
      { name: 'medium', width: 768 },
      { name: 'large', width: 1536 },
      // Social share image (Facebook, LinkedIn, X), cropped around the focal point.
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
    // A part of a file (Range request, 206: how browsers fetch videos) must not be kept by Vercel's
    // CDN: it kept the first 1 MB of a video and served it to every later request, whatever range
    // was asked for, so hero videos never started and the browser fetched the same MB 30+ times.
    // Whole files (200) stay cached as before.
    modifyResponseHeaders: ({ headers }) => {
      if (headers.has('Content-Range')) {
        headers.set('Cache-Control', 'private, no-store')
        headers.set('CDN-Cache-Control', 'no-store')
        headers.set('Vercel-CDN-Cache-Control', 'no-store')
      }
      return headers
    },
  },
  fields: [
    {
      name: 'alt',
      label: 'Alternative Text',
      type: 'textarea',
      admin: {
        description:
          'Required for images. Describe what the image shows, for people using screen readers and for search engines (not the file name).',
      },
      // Checked for people in the admin (uploads and saves); import scripts have no user and get the
      // file name's words (fillDefaults). Same rule as the dashboard's Site Health check.
      validate: (value: string | null | undefined, { data, req }: { data: { mimeType?: string; filename?: string }; req: { user?: unknown; file?: { mimetype?: string; name?: string } } }) => {
        const mime = data?.mimeType ?? req?.file?.mimetype ?? ''
        if (!req?.user || !mime.startsWith('image/')) return true
        return altProblem(value, data?.filename ?? req?.file?.name) ?? true
      },
    },
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      admin: { description: 'Required. A short name for the file, shown in the Media Library.' },
      validate: (value: string | null | undefined, { req }: { req: { user?: unknown } }) => (!req?.user ? true : (titleProblem(value) ?? true)),
    },
    { name: 'caption', label: 'Image Caption', type: 'textarea' },
    { name: 'description', label: 'Description', type: 'textarea' },
    {
      name: 'uploadedBy',
      label: 'Uploaded by',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
    },
    wpIdField,
  ],
}
