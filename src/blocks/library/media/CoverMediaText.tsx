'use client'

import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { safeColor } from '../../fields'
import { fileURL, mediaImgProps, useMedia, type MediaDoc } from './useMedia'

type MediaValue = number | MediaDoc | null | undefined
const hasRichText = (v: unknown) => Boolean((v as { root?: { children?: unknown[] } } | null)?.root?.children?.length)

export type CoverProps = {
  image?: MediaValue
  backgroundColor?: string | null
  overlayColor?: string | null
  overlayOpacity?: number | null
  minHeight?: number | null
  contentPosition?: 'left' | 'center' | 'right' | null
  verticalAlign?: 'top' | 'center' | 'bottom' | null
  textColor?: string | null
  fixed?: boolean | null
  content?: unknown
}

/**
 * Cover (WordPress "Cover"): text over a background image or colour, with a tinted overlay so the
 * text stays readable; height, text position and colours can be set.
 */
export function Cover({
  image,
  backgroundColor,
  overlayColor,
  overlayOpacity,
  minHeight,
  contentPosition,
  verticalAlign,
  textColor,
  fixed,
  content,
}: CoverProps) {
  const doc = useMedia(image)
  const src = fileURL(doc, 'large')
  const opacity = Math.min(100, Math.max(0, overlayOpacity ?? (src ? 50 : 0))) / 100
  const style = {
    '--kb-cover-min': `${Math.max(120, minHeight || 400)}px`,
    '--kb-cover-bg': safeColor(backgroundColor) ?? '#04264d',
    '--kb-cover-overlay': safeColor(overlayColor) ?? '#04264d',
    '--kb-cover-opacity': opacity,
    '--kb-cover-text': safeColor(textColor) ?? '#ffffff',
    ...(fixed && src ? { backgroundImage: `url("${src}")` } : {}),
  } as React.CSSProperties
  return (
    <div
      className={`kb-m-cover kb-m-cover--x-${contentPosition || 'center'} kb-m-cover--y-${verticalAlign || 'center'}${fixed && src ? ' kb-m-cover--fixed' : ''}`}
      style={style}
    >
      {src && !fixed && doc ? <img {...mediaImgProps(doc, 'large')} alt="" aria-hidden="true" className="kb-m-cover__img" /> : null}
      <span aria-hidden="true" className="kb-m-cover__overlay" />
      <div className="kb-m-cover__inner">
        {hasRichText(content) ? (
          <RichText className="kb-m-cover__text" data={content as SerializedEditorState} disableContainer={false} />
        ) : (
          <p className="kb-m-cover__text">Add the cover text with “Edit”.</p>
        )}
      </div>
    </div>
  )
}

export type MediaTextProps = {
  media?: MediaValue
  position?: 'left' | 'right' | null
  mediaWidth?: string | null
  verticalAlign?: 'top' | 'center' | 'bottom' | null
  crop?: boolean | null
  stackOnMobile?: boolean | null
  backgroundColor?: string | null
  content?: unknown
}

/**
 * Media & Text (WordPress "Media & Text"): an image or video beside text; the media side, its
 * width and the vertical alignment can be set. Stacks on phones (media first).
 */
export function MediaText({ media, position, mediaWidth, verticalAlign, crop, stackOnMobile = true, backgroundColor, content }: MediaTextProps) {
  const doc = useMedia(media)
  const src = fileURL(doc, 'large')
  const width = Math.min(70, Math.max(25, Number(mediaWidth) || 50))
  const bg = safeColor(backgroundColor)
  const isVideo = doc?.mimeType?.startsWith('video/')
  return (
    <div
      className={`kb-m-mt kb-m-mt--${position === 'right' ? 'right' : 'left'} kb-m-mt--y-${verticalAlign || 'center'}${crop ? ' kb-m-mt--crop' : ''}${stackOnMobile !== false ? ' kb-m-mt--stack' : ''}${bg ? ' kb-m-mt--bg' : ''}`}
      style={{ '--kb-mt-w': `${width}%`, ...(bg ? { '--kb-mt-bg': bg } : {}) } as React.CSSProperties}
    >
      <div className="kb-m-mt__media">
        {doc && src ? (
          isVideo ? (
            <video controls playsInline preload="metadata" src={fileURL(doc) ?? undefined} />
          ) : (
            <img {...mediaImgProps(doc, 'large')} />
          )
        ) : (
          <span className="kb-m-empty">Choose an image or video with “Edit”.</span>
        )}
      </div>
      <div className="kb-m-mt__text">
        {hasRichText(content) ? <RichText data={content as SerializedEditorState} disableContainer={false} /> : <p>Add the text with “Edit”.</p>}
      </div>
    </div>
  )
}
