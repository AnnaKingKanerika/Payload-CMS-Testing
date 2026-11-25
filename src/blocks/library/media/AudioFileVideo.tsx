'use client'

import React from 'react'

import { YouTube, youTubeId } from '@/sections/media'

import { fileSize, fileURL, useMedia, type MediaDoc } from './useMedia'

type MediaValue = number | MediaDoc | null | undefined

export type AudioProps = {
  file?: MediaValue
  url?: string | null
  caption?: string | null
  autoplay?: boolean | null
  loop?: boolean | null
}

/** Audio (WordPress "Audio"): an uploaded file or a link, with the browser's player. */
export function Audio({ file, url, caption, autoplay, loop }: AudioProps) {
  const doc = useMedia(file)
  const src = fileURL(doc) || url?.trim() || ''
  if (!src) return <p className="kb-m-empty">Audio: choose a file or paste a link with “Edit”.</p>
  return (
    <figure className="kb-m-audio">
      <audio autoPlay={Boolean(autoplay)} controls loop={Boolean(loop)} preload="none" src={src}>
        <a href={src}>Download the audio</a>
      </audio>
      {caption ? <figcaption className="kb-m-caption">{caption}</figcaption> : null}
    </figure>
  )
}

export type FileProps = {
  file?: MediaValue
  label?: string | null
  showButton?: boolean | null
  buttonLabel?: string | null
}

const FileIcon = () => (
  <svg aria-hidden="true" fill="none" height="28" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" viewBox="0 0 24 24" width="28">
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
)

/** File (WordPress "File"): a link to a file and a Download button; both open it in a new tab. */
export function File({ file, label, showButton = true, buttonLabel }: FileProps) {
  const doc = useMedia(file)
  const src = fileURL(doc)
  if (!doc || !src) return <p className="kb-m-empty">File: choose a file with “Edit”.</p>
  const name = label?.trim() || doc.title || doc.filename || 'Download'
  const meta = [doc.mimeType?.split('/').pop()?.toUpperCase(), fileSize(doc.filesize)].filter(Boolean).join(' · ')
  return (
    <div className="kb-m-file">
      <span className="kb-m-file__icon">
        <FileIcon />
      </span>
      <span className="kb-m-file__text">
        <a className="kb-m-file__name" href={src} rel="noopener" target="_blank">
          {name}
        </a>
        {meta ? <span className="kb-m-file__meta">{meta}</span> : null}
      </span>
      {showButton ? (
        <a className="kb-m-file__btn" download={doc.filename ?? undefined} href={src} rel="noopener" target="_blank">
          {buttonLabel?.trim() || 'Download'}
        </a>
      ) : null}
    </div>
  )
}

export type VideoProps = {
  file?: MediaValue
  url?: string | null
  poster?: MediaValue
  caption?: string | null
  controls?: boolean | null
  autoplay?: boolean | null
  loop?: boolean | null
  muted?: boolean | null
}

/**
 * Video (WordPress "Video"): an uploaded video or a link. YouTube links show the poster with a play
 * button; the YouTube player loads only after a click. Autoplay always plays muted (browsers
 * block autoplay with sound).
 */
export function Video({ file, url, poster, caption, controls = true, autoplay, loop, muted }: VideoProps) {
  const doc = useMedia(file)
  const posterDoc = useMedia(poster)
  const link = url?.trim() || ''
  const posterSrc = fileURL(posterDoc, 'large')
  const src = fileURL(doc) || link
  if (!src) return <p className="kb-m-empty">Video: choose a file or paste a link with “Edit”.</p>
  const yt = !doc && youTubeId(link)
  return (
    <figure className="kb-m-video">
      {yt ? (
        <YouTube className="kb-m-video__yt" poster={posterSrc} title={caption || 'Video'} url={link} />
      ) : (
        <video
          autoPlay={Boolean(autoplay)}
          className="kb-m-video__player"
          controls={controls !== false}
          loop={Boolean(loop)}
          muted={Boolean(muted || autoplay)}
          playsInline
          poster={posterSrc ?? undefined}
          preload={autoplay ? 'auto' : 'metadata'}
          src={src}
        />
      )}
      {caption ? <figcaption className="kb-m-caption">{caption}</figcaption> : null}
    </figure>
  )
}
