'use client'

import { useEffect, useState } from 'react'

import type { Media as MediaDoc } from '@/payload-types'
import { mediaURL } from '@/components/site/Media'

export type { MediaDoc }
type MaybeMedia = number | MediaDoc | null | undefined

/** One request per file, shared by every preview on the page. */
const cache = new Map<number, Promise<MediaDoc | null>>()
const load = (id: number) => {
  if (!cache.has(id))
    cache.set(
      id,
      fetch(`/api/media/${id}?depth=0`, { credentials: 'include' })
        .then((r) => (r.ok ? (r.json() as Promise<MediaDoc>) : null))
        .catch(() => null),
    )
  return cache.get(id)!
}

/**
 * A Media document from an upload field's value. On the website the value is already the
 * document; in the editor preview it is only the ID, so the document is fetched (public API).
 */
export function useMedia(value: MaybeMedia): MediaDoc | null {
  const [doc, setDoc] = useState<MediaDoc | null>(value && typeof value === 'object' ? value : null)
  useEffect(() => {
    let live = true
    if (typeof value === 'number') void load(value).then((d) => live && setDoc(d))
    else setDoc(value && typeof value === 'object' ? value : null)
    return () => {
      live = false
    }
  }, [value])
  return doc
}

/** Several upload values (hasMany / arrays), in order; missing files are left out. */
export function useMediaList(values: MaybeMedia[] | null | undefined): MediaDoc[] {
  const key = JSON.stringify((values ?? []).map((v) => (v && typeof v === 'object' ? v.id : v)))
  const initial = (values ?? []).filter((v): v is MediaDoc => Boolean(v && typeof v === 'object'))
  const [docs, setDocs] = useState<MediaDoc[]>(initial)
  useEffect(() => {
    let live = true
    void Promise.all((values ?? []).map((v) => (typeof v === 'number' ? load(v) : Promise.resolve(v && typeof v === 'object' ? v : null)))).then(
      (list) => live && setDocs(list.filter((d): d is MediaDoc => Boolean(d))),
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return docs
}

export const fileURL = (doc: MediaDoc | null | undefined, size?: 'thumbnail' | 'medium' | 'large') => mediaURL(doc ?? null, size)

/** "2.4 MB" for a file size in bytes. */
export const fileSize = (bytes?: number | null) => {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** An image of a Media document: alt text from Media, lazy-loaded, intrinsic size kept. */
export function mediaImgProps(doc: MediaDoc, size: 'thumbnail' | 'medium' | 'large' = 'large') {
  return {
    src: fileURL(doc, size) ?? '',
    alt: doc.alt ?? '',
    width: doc.width ?? undefined,
    height: doc.height ?? undefined,
    loading: 'lazy' as const,
    decoding: 'async' as const,
  }
}
