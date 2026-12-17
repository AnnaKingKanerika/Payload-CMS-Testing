import type { Endpoint, PayloadRequest } from 'payload'

import { randomUUID } from 'crypto'
import { createWriteStream } from 'fs'
import { mkdir, rm } from 'fs/promises'
import os from 'os'
import path from 'path'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'
import { addDataAndFileToRequest, APIError, Forbidden } from 'payload'

import { mediaEditors } from '../../access'
import { findMediaUsage } from './mediaUsage'
import { canBypass, limitFor, MEDIA_SETTINGS_SLUG, type MediaSettingsDoc } from './uploadLimits'

/**
 * Media → Replace file (WordPress "Enable Media Replace"): a new file for an existing media item.
 * The item keeps its ID, so every page, post and template that uses it shows the new file; a file
 * of the same type also keeps its file name, so links to /api/media/file/<name> keep working.
 * Image sizes are made again from the new file, and the pages that use it are cleared from the
 * site cache.
 *
 * With Vercel Blob the browser first sends the file to a holding place on Blob (Vercel's 4.5 MB
 * request limit), the server checks it as any upload (type, SVG safety, Media Settings limits) and
 * only then writes it over the old file. Without Blob (local copy) and for SVGs, the file comes to
 * the server directly.
 */

/** Holding place on Blob for files waiting to replace one (removed once used). */
const STAGING = '_replace'

const blobToken = () => process.env.BLOB_READ_WRITE_TOKEN || ''

/** Who may replace files: the same people who may edit media (access/index.ts mediaEditors). */
const canReplace = (req: PayloadRequest) => mediaEditors({ req } as Parameters<typeof mediaEditors>[0]) === true

const extOf = (name: string) => (name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : '')
const baseOf = (name: string) => (name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name)

/** Image, video, audio or document: a file can only be replaced by one of the same kind. */
const kindOf = (mime: string) => {
  const top = (mime || '').split('/')[0]
  return top === 'image' || top === 'video' || top === 'audio' ? top : 'document'
}
const KIND_LABEL = { image: 'an image', video: 'a video', audio: 'an audio file', document: 'a document' }

const routeId = (req: PayloadRequest) => {
  const id = (req.routeParams as { id?: unknown } | undefined)?.id
  if (typeof id !== 'string' && typeof id !== 'number') throw new APIError('Missing media id.', 400, null, true)
  return String(id)
}

type MediaDoc = { id: number | string; filename?: string | null; mimeType?: string | null; sizes?: unknown }

/** GET /api/media/:id/usage: where the file is used ("Used in"). Signed-in users only (titles of drafts). */
const usageEndpoint: Endpoint = {
  path: '/:id/usage',
  method: 'get',
  handler: async (req) => {
    if (!req.user) throw new Forbidden(req.t)
    const media = (await req.payload.findByID({ collection: 'media', id: routeId(req), depth: 0, overrideAccess: true }).catch(() => null)) as MediaDoc | null
    if (!media) return Response.json({ message: 'Not found' }, { status: 404 })
    const result = await findMediaUsage(req, media, 200)
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
  },
}

/**
 * POST /api/media/:id/replace-upload: lets the browser send the new file to Blob's holding place
 * (@vercel/blob/client upload(), handleUploadUrl). Only to "_replace/<id>/…", only for people who
 * may replace files, and within the Media Settings size limit for its type.
 */
const replaceUploadEndpoint: Endpoint = {
  path: '/:id/replace-upload',
  method: 'post',
  handler: async (req) => {
    const token = blobToken()
    if (!token) return Response.json({ message: 'Files are not stored on Vercel Blob here.' }, { status: 404 })
    const id = routeId(req)
    const { handleUpload } = await import('@vercel/blob/client')
    const body = (await req.json?.()) as Parameters<typeof handleUpload>[0]['body']
    const result = await handleUpload({
      body,
      request: req as unknown as Request,
      token,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if (!canReplace(req)) throw new Forbidden(req.t)
        if (!pathname.startsWith(`${STAGING}/${id}/`) || pathname.includes('..')) throw new APIError('Invalid upload path.', 400, null, true)
        const { mimeType } = JSON.parse(clientPayload || '{}') as { mimeType?: string }
        const settings = (await req.payload.findGlobal({ slug: MEDIA_SETTINGS_SLUG, depth: 0, overrideAccess: true }).catch(() => null)) as MediaSettingsDoc | null
        const limit = mimeType && !canBypass(settings, req.user as { id?: number | string; role?: string | null } | null) ? limitFor(settings, mimeType) : null
        return {
          addRandomSuffix: true,
          ...(mimeType ? { allowedContentTypes: [mimeType] } : {}),
          ...(limit ? { maximumSizeInBytes: limit.bytes } : {}),
        }
      },
    })
    return Response.json(result)
  },
}

/** Copies a file from Blob's holding place to a temp file (large videos never sit in memory). */
async function downloadStaged(pathname: string): Promise<{ tempFilePath: string; size: number; contentType: string }> {
  const { head } = await import('@vercel/blob')
  const meta = await head(pathname, { token: blobToken() })
  const res = await fetch(`${meta.url}?v=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok || !res.body) throw new APIError('The uploaded file could not be read. Please try again.', 400, null, true)
  const dir = path.join(os.tmpdir(), 'media-replace')
  await mkdir(dir, { recursive: true })
  const tempFilePath = path.join(dir, randomUUID())
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(tempFilePath))
  return { tempFilePath, size: meta.size, contentType: meta.contentType }
}

/**
 * POST /api/media/:id/replace: puts the new file in place.
 * Body: JSON { staged, name, mimeType } after a Blob upload, or a form with "file" (no Blob, SVG).
 */
const replaceEndpoint: Endpoint = {
  path: '/:id/replace',
  method: 'post',
  handler: async (req) => {
    if (!canReplace(req)) throw new APIError('Only editors, administrators and the SEO team can replace files.', 403, null, true)
    const id = routeId(req)
    const media = (await req.payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true }).catch(() => null)) as MediaDoc | null
    if (!media?.filename) return Response.json({ message: 'Not found' }, { status: 404 })

    let staged: string | null = null
    let tempFilePath: string | null = null
    try {
      let file: NonNullable<PayloadRequest['file']>
      const contentType = (req.headers.get('Content-Type') || '').split(';')[0]
      if (contentType === 'application/json') {
        const body = ((await req.json?.()) ?? {}) as { staged?: string; name?: string; mimeType?: string }
        if (!blobToken() || typeof body.staged !== 'string' || !body.staged.startsWith(`${STAGING}/${id}/`) || body.staged.includes('..')) {
          throw new APIError('Invalid upload.', 400, null, true)
        }
        staged = body.staged
        const got = await downloadStaged(body.staged)
        tempFilePath = got.tempFilePath
        const name = typeof body.name === 'string' && body.name ? path.basename(body.name) : path.basename(body.staged)
        file = { name, mimetype: body.mimeType || got.contentType, size: got.size, data: Buffer.alloc(0), tempFilePath }
      } else {
        await addDataAndFileToRequest(req)
        if (!req.file || (req.file as { clientUploadContext?: unknown }).clientUploadContext) throw new APIError('Choose a file to upload.', 400, null, true)
        file = req.file
      }

      const oldName = media.filename
      const oldMime = media.mimeType ?? ''
      if (kindOf(file.mimetype) !== kindOf(oldMime)) {
        throw new APIError(`“${oldName}” is ${KIND_LABEL[kindOf(oldMime)]}: replace it with a file of the same kind.`, 400, null, true)
      }
      // Same type: the old file name (old links keep working). Another type (e.g. PNG for a JPG):
      // the old name with the new extension.
      const sameType = file.mimetype === oldMime || (extOf(file.name) !== '' && extOf(file.name) === extOf(oldName))
      file.name = sameType ? oldName : `${baseOf(oldName)}.${extOf(file.name) || extOf(oldName)}`

      // Where it is used, with the old file names (resized copies may get new ones): cleared below.
      const usage = await findMediaUsage(req, media, 500).catch(() => null)

      const { MEDIA_REPLACE_CONTEXT, purgeMediaUsage } = await import('../site/siteCache')
      req.context = { ...(req.context ?? {}), [MEDIA_REPLACE_CONTEXT]: true }
      const doc = await req.payload.update({
        collection: 'media',
        id,
        data: {},
        file,
        // Keep the same name: Payload would otherwise add "-1" because this item already has it.
        overwriteExistingFiles: true,
        overrideAccess: false,
        req,
        depth: 1,
      })

      // Usage unknown (search failed): the whole website.
      const cleared = await purgeMediaUsage(req.payload, usage?.usages ?? [], usage ? usage.more : true)
      req.payload.logger.info(`Media #${id}: file replaced by ${String((req.user as { email?: string } | null)?.email ?? 'a user')} (${oldName} → ${String(doc.filename)}); cache cleared: ${cleared}`)
      return Response.json({
        doc,
        sameName: doc.filename === oldName,
        usedIn: usage?.usages.length ?? null,
        message:
          doc.filename === oldName
            ? `File replaced. “${oldName}” now shows the new file everywhere it is used.`
            : `File replaced. Its name is now “${String(doc.filename)}”: pages that use the media item show the new file; links typed by hand to “${oldName}” no longer work.`,
      })
    } finally {
      if (staged) {
        const { del } = await import('@vercel/blob')
        await del(staged, { token: blobToken() }).catch(() => undefined)
      }
      if (tempFilePath) await rm(tempFilePath, { force: true }).catch(() => undefined)
    }
  },
}

export const mediaToolEndpoints: Endpoint[] = [usageEndpoint, replaceUploadEndpoint, replaceEndpoint]

