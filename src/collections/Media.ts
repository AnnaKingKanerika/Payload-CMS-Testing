import type {
  CollectionAfterReadHook,
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'

import { APIError } from 'payload'

import { loggedIn } from '../access'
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
    update: loggedIn,
    delete: loggedIn,
  },
  hooks: {
    beforeOperation: [enforceUploadLimits, renameIfTaken],
    afterRead: [fileUrlsWithoutSlash],
    beforeValidate: [fillDefaults],
    beforeChange: [setUploader],
  },
  upload: {
    // Without Vercel Blob, files go to ./media; MEDIA_DIR sends a script's files elsewhere (a
    // production import run while Blob is unavailable must not mix its files with local ones).
    ...(process.env.MEDIA_DIR ? { staticDir: process.env.MEDIA_DIR } : {}),
    // All image and video formats; their size limits are set in Media > Media Settings.
    // audio/*: the Audio and Playlist blocks of the editor.
    mimeTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'application/json'],
    imageSizes: [
      { name: 'thumbnail', width: 300 },
      { name: 'medium', width: 768 },
      { name: 'large', width: 1536 },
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
