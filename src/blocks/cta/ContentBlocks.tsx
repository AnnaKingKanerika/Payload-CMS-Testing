'use client'

import React from 'react'

import { EmbedBlock, YouTubeEmbedBlock } from '../embeds/embeds'
import { mediaImgProps, useMedia, type MediaDoc } from '../library/media/useMedia'

/*
 * Content blocks of kanerika.com's blog posts, next to the CTA card (CTACard.tsx) and the TL;DR
 * (callout): Video CTA, Podcast, Expert Quote and Image Highlight. One design each, so a change
 * here updates every post and page that uses the block. Styles: blocks.css (.kb-vcta, .kb-pod,
 * .kb-xq, .kb-imgh).
 */

type MaybeMedia = number | MediaDoc | null | undefined

export type VideoCTAProps = { eyebrow?: string | null; title?: string | null; description?: string | null; url?: string | null }

/** Video CTA: a small label, a title and a line of text above a YouTube video (kanerika.com's "Watch on YouTube" box). */
export function VideoCTA({ eyebrow, title, description, url }: VideoCTAProps) {
  return (
    <figure className="kb-vcta">
      <div className="kb-vcta__head">
        <p className="kb-vcta__eyebrow">{eyebrow || 'Watch on YouTube'}</p>
        {title ? <p className="kb-vcta__title">{title}</p> : <p className="kb-vcta__title kb-vcta__title--empty">Add a title with “Edit”.</p>}
        {description ? <p className="kb-vcta__text">{description}</p> : null}
      </div>
      <YouTubeEmbedBlock title={title} url={url} />
    </figure>
  )
}

export type PodcastProps = { url?: string | null; title?: string | null }

/** Podcast: a Spotify episode (or show) player, as in kanerika.com's posts. */
export function Podcast({ url, title }: PodcastProps) {
  return (
    <div className="kb-pod">
      <EmbedBlock title={title || 'Kanerika podcast'} url={url} />
    </div>
  )
}

export type ExpertQuoteProps = {
  photo?: MaybeMedia
  quote?: string | null
  name?: string | null
  role?: string | null
  sourceText?: string | null
  linkText?: string | null
  linkUrl?: string | null
}

/** Expert Quote: a quote with the person's photo, name and role, and where it was said. */
export function ExpertQuote({ photo, quote, name, role, sourceText, linkText, linkUrl }: ExpertQuoteProps) {
  const doc = useMedia(photo)
  return (
    <figure className="kb-xq">
      <span className="kb-xq__photo">
        {doc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img {...mediaImgProps(doc, 'thumbnail')} alt={doc.alt || name || ''} height={72} width={72} />
        ) : (
          <span aria-hidden="true" className="kb-xq__photo-empty" />
        )}
        <span aria-hidden="true" className="kb-xq__badge">
          <svg fill="#fff" height="14" viewBox="0 0 24 24" width="14">
            <path d="M7 7h4v4c0 3-1.5 5-4 6l-1-1.5c1.5-.8 2.3-2 2.4-3.5H7zm8 0h4v4c0 3-1.5 5-4 6l-1-1.5c1.5-.8 2.3-2 2.4-3.5H15z" />
          </svg>
        </span>
      </span>
      <blockquote className="kb-xq__quote">{quote ? `“${quote.replace(/^[“"]|[”"]$/g, '')}”` : 'Add the quote with “Edit”.'}</blockquote>
      <figcaption className="kb-xq__by">
        {name ? <b>{name}</b> : null}
        {role ? `, ${role}` : null}
        {sourceText || (linkText && linkUrl) ? (
          <>
            <br />
            {sourceText ? `${sourceText} ` : null}
            {linkText && linkUrl ? (
              <a href={linkUrl} rel="noopener" target="_blank">
                {linkText}
              </a>
            ) : null}
          </>
        ) : null}
      </figcaption>
    </figure>
  )
}

export type ImageHighlightProps = { image?: MaybeMedia; caption?: string | null }

/** Image Highlight: an infographic or diagram, centred at the text's full width. */
export function ImageHighlight({ image, caption }: ImageHighlightProps) {
  const doc = useMedia(image)
  if (!doc) return <p className="kb-widget-empty">Choose an image with “Edit”.</p>
  return (
    <figure className="kb-imgh">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...mediaImgProps(doc, 'large')} />
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}
