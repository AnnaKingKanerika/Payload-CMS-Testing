'use client'

import React, { useEffect, useRef, useState } from 'react'

import { mediaImgProps, useMediaList, type MediaDoc } from './useMedia'

export type GalleryProps = {
  images?: (number | MediaDoc)[] | null
  columns?: string | null
  gap?: string | null
  crop?: boolean | null
  captions?: boolean | null
  lightbox?: boolean | null
  caption?: string | null
}

/**
 * Gallery (WordPress "Gallery"): images in 2–4 columns, optionally cropped to the same shape, with
 * their Media captions; a click can open the image large (lightbox, arrows / Esc to close).
 */
export function Gallery({ images, columns, gap, crop = true, captions, lightbox, caption }: GalleryProps) {
  const docs = useMediaList(images)
  const [open, setOpen] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open !== null && !d.open) d.showModal()
    if (open === null && d.open) d.close()
  }, [open])

  if (!docs.length) return <p className="kb-m-empty">Gallery: choose images with “Edit”.</p>

  const cols = Math.min(4, Math.max(2, Number(columns) || 3))
  const step = (dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + docs.length) % docs.length))
  const current = open === null ? null : docs[open]

  return (
    <figure className={`kb-m-gallery kb-m-gallery--gap-${gap || 'medium'}${crop ? ' kb-m-gallery--crop' : ''}`}>
      <ul className="kb-m-gallery__grid" style={{ '--kb-cols': cols } as React.CSSProperties}>
        {docs.map((doc, i) => {
          const img = <img {...mediaImgProps(doc, cols >= 3 ? 'medium' : 'large')} />
          return (
            <li className="kb-m-gallery__item" key={`${doc.id}-${i}`}>
              {lightbox ? (
                <button aria-label={`Open image ${i + 1} of ${docs.length}${doc.alt ? `: ${doc.alt}` : ''}`} className="kb-m-gallery__open" onClick={() => setOpen(i)} type="button">
                  {img}
                </button>
              ) : (
                img
              )}
              {captions && doc.caption ? <span className="kb-m-gallery__cap">{doc.caption}</span> : null}
            </li>
          )
        })}
      </ul>
      {caption ? <figcaption className="kb-m-caption">{caption}</figcaption> : null}
      {lightbox ? (
        <dialog
          aria-label="Image viewer"
          className="kb-m-lightbox"
          onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          onClose={() => setOpen(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') step(1)
            if (e.key === 'ArrowLeft') step(-1)
          }}
          ref={dialog}
        >
          {current ? (
            <figure className="kb-m-lightbox__figure">
              <img {...mediaImgProps(current, 'large')} loading="eager" />
              {current.caption ? <figcaption>{current.caption}</figcaption> : null}
            </figure>
          ) : null}
          <button aria-label="Close" className="kb-m-lightbox__btn kb-m-lightbox__close" onClick={() => setOpen(null)} type="button">
            ×
          </button>
          {docs.length > 1 ? (
            <>
              <button aria-label="Previous image" className="kb-m-lightbox__btn kb-m-lightbox__prev" onClick={() => step(-1)} type="button">
                ‹
              </button>
              <button aria-label="Next image" className="kb-m-lightbox__btn kb-m-lightbox__next" onClick={() => step(1)} type="button">
                ›
              </button>
            </>
          ) : null}
        </dialog>
      ) : null}
    </figure>
  )
}
