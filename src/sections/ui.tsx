import React from 'react'

import type { Media as MediaType } from '@/payload-types'
import { mediaURL } from '@/components/site/Media'
import { SmartLink } from '@/components/site/SmartLink'

import type { ButtonStyle } from './fields'

/** Stored shape of linkField(). */
export type LinkValue = { label?: string | null; url?: string | null; newTab?: boolean | null; style?: ButtonStyle | string | null } | null | undefined
type MediaValue = number | MediaType | null | undefined

/** The arrow shown after button text on kanerika.com. */
export const Arrow = () => (
  <svg aria-hidden="true" className="ks-btn__arrow" fill="none" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/** A section button (linkField value). Renders nothing without text and URL. */
export function SectionButton({ link, className, fallbackStyle = 'blue' }: { link: LinkValue; className?: string; fallbackStyle?: ButtonStyle }) {
  if (!link?.label || !link.url) return null
  const style = link.style || fallbackStyle
  return (
    <SmartLink
      className={`ks-btn ks-btn--${style}${className ? ` ${className}` : ''}`}
      href={link.url}
      newTab={link.newTab}
    >
      <span>{link.label}</span>
      <Arrow />
    </SmartLink>
  )
}

/** A heading whose "coloured words" are wrapped in a span (styled per section). */
export function Highlight({ text, highlight }: { text?: string | null; highlight?: string | null }) {
  if (!text) return null
  const at = highlight ? text.indexOf(highlight) : -1
  if (!highlight || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <span className="ks-hl">{highlight}</span>
      {text.slice(at + highlight.length)}
    </>
  )
}

/** srcset of a Media image: its resized copies (300 / 768 / 1536px) and the file itself. */
export const srcSetOf = (media: MediaType): string | undefined => {
  const all = [...Object.values(media.sizes ?? {}), { url: media.url, width: media.width }]
  const seen = new Set<number>()
  const list = all
    .filter((x): x is { url: string; width: number } => Boolean(x?.url && x.width))
    .sort((a, b) => a.width - b.width)
    .filter((x) => !seen.has(x.width) && Boolean(seen.add(x.width)))
  return list.length > 1 ? list.map((x) => `${x.url} ${x.width}w`).join(', ') : undefined
}

/**
 * An image from Media; decorative (alt="") unless the file has alt text. With `sizes` (the shown
 * width per screen size), the browser picks the smallest resized copy that fits (srcset).
 */
export function Img({
  media,
  className,
  size,
  sizes,
  priority,
  alt,
}: {
  media: MediaValue
  className?: string
  size?: 'thumbnail' | 'medium' | 'large'
  sizes?: string
  priority?: boolean
  alt?: string
}) {
  if (!media || typeof media !== 'object') return null
  const src = mediaURL(media, size)
  if (!src) return null
  const srcSet = sizes ? srcSetOf(media) : undefined
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={alt ?? media.alt ?? ''}
      className={className}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      height={media.height ?? undefined}
      loading={priority ? 'eager' : 'lazy'}
      sizes={srcSet ? sizes : undefined}
      src={src}
      srcSet={srcSet}
      width={media.width ?? undefined}
    />
  )
}

export const urlOf = (media: MediaValue) => (media && typeof media === 'object' ? mediaURL(media) : null)

/** Classes that hide a section or element per screen size (sections.css). */
export const hideClasses = (hideOn?: (string | null)[] | null) => (hideOn ?? []).map((d) => `ks-hide-${d}`).join(' ')

/** Stored shape of spacingField(). */
export type SpacingValue = { top?: number | null; bottom?: number | null; topMobile?: number | null; bottomMobile?: number | null } | null | undefined

/** CSS variables for spacingField() (--ks-pt / --ks-pb, mobile --ks-pt-m / --ks-pb-m; see sections.css .ks-space). */
export const spacingStyle = (s: SpacingValue, d: [number, number, number, number]): React.CSSProperties =>
  ({
    '--ks-pt': `${s?.top ?? d[0]}px`,
    '--ks-pb': `${s?.bottom ?? d[1]}px`,
    '--ks-pt-m': `${s?.topMobile ?? d[2]}px`,
    '--ks-pb-m': `${s?.bottomMobile ?? d[3]}px`,
  }) as React.CSSProperties
