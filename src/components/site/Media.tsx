import React from 'react'

import type { Media as MediaType } from '@/payload-types'

type MaybeMedia = number | MediaType | null | undefined
type Size = 'thumbnail' | 'medium' | 'large'

/** URL of an uploaded file, preferring a resized copy when one exists. */
export const mediaURL = (media: MaybeMedia, size?: Size): string | null => {
  if (!media || typeof media !== 'object') return null
  return (size && media.sizes?.[size]?.url) || media.url || null
}

/** Card picture for items with no featured image (Kanerika logo, 1200 × 600). */
export const DEFAULT_LISTING_IMAGE = '/brand/default-listing-image.jpg'

export function Media({
  media,
  size = 'large',
  className,
  priority,
  fallback,
}: {
  media: MaybeMedia
  size?: Size
  className?: string
  priority?: boolean
  /** Show the default listing picture when there is no image. */
  fallback?: boolean
}) {
  const url = mediaURL(media, size)
  if (!url || !media || typeof media !== 'object') {
    if (!fallback) return null
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={className}
        src={DEFAULT_LISTING_IMAGE}
        alt=""
        width={1200}
        height={600}
        loading={priority ? 'eager' : 'lazy'}
      />
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={url}
      alt={media.alt ?? ''}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
    />
  )
}
