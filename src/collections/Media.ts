import type {
  CollectionAfterReadHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  PayloadRequest,
} from 'payload'

import { readFile } from 'fs/promises'
import { APIError } from 'payload'

import { editorsOnly, isEditorOrAdmin, loggedIn, mediaEditors } from '../access'
import { originUrl } from '../lib/mediaFallback'
import { wpIdField } from '../fields/shared'
import { mediaToolEndpoints } from '../lib/admin/mediaReplace'
import { findMediaUsage, usageText } from '../lib/admin/mediaUsage'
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

// --- Delete safety: a file that is still used somewhere cannot be deleted (src/lib/admin/mediaUsage.ts) ---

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
  const { usages, more } = await findMediaUsage(req, media, 5)
  if (!usages.length) return
  throw new APIError(
    `“${media.filename ?? `#${id}`}” cannot be deleted: it is still used in ${usages.map(usageText).join('; ')}${more ? ' and maybe more' : ''}. Remove or replace it there first (Media → the file → Used in).`,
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
  // Replace file and Used in (src/lib/admin/mediaReplace.ts): /api/media/:id/replace, /:id/usage.
  endpoints: mediaToolEndpoints,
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
    // Fonts (woff2, woff, ttf, otf): Tools → Appearance → Fonts, uploaded fonts.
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
      'font/woff2',
      'font/woff',
      'font/ttf',
      'font/otf',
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
    // Edit screen sidebar: Replace file and Used in. No column in the database.
    {
      name: 'mediaTools',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/MediaLibrary/MediaTools#MediaToolsField' } },
    },
    wpIdField,
  ],
}
