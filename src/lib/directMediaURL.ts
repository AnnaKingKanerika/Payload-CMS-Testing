import type { Media } from '@/payload-types'

/**
 * Public Vercel Blob address of the Vercel Blob store (the one the media plugin uses), or null
 * when files are not on Blob (local dev). Built from the store id only, which is public.
 */
const blobBase = (() => {
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.match(/^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i)?.[1]?.toLowerCase()
  return process.env.STORAGE_VERCEL_BLOB_BASE_URL || (storeId ? `https://${storeId}.public.blob.vercel-storage.com` : null)
})()

/**
 * A media file's address straight on Blob's CDN, for files that must start fast (hero videos and
 * their posters). /api/media/file/... goes through the app first: 0.5–1 s before the first byte
 * and never cached by the CDN; Blob's own address answers in ~0.1 s from its CDN. Elsewhere (no
 * Blob, or a file without a name) it is the usual media URL. Server components only.
 */
export function directMediaURL(media: Media | number | null | undefined): string | null {
  if (!media || typeof media !== 'object') return null
  if (!blobBase || !media.filename) return media.url ?? null
  const key = [media.prefix, encodeURIComponent(media.filename)].filter(Boolean).join('/')
  return `${blobBase}/${key}`
}
