'use client'

import { useDocumentInfo, useEditDepth } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { GUIDES } from './guides'
import './index.scss'

/**
 * "How to use …" button and guide popup, e.g. on Payload Form and Redirects screens. The topic comes
 * from the component's clientProps ({ topic: 'forms' | 'redirects' }); the texts live in guides.tsx.
 * On a list (beforeList) the button gets a row of its own; on an edit screen it sits by Save.
 */
export function HelpGuide({ topic = 'forms' }: { topic?: string }) {
  const depth = useEditDepth()
  const { collectionSlug } = useDocumentInfo()
  const onList = !collectionSlug
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const guide = GUIDES[topic]

  useEffect(() => setMounted(true), [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (depth > 1 || !guide) return null
  const button = (
    <button className="kc-help__open" onClick={() => setOpen(true)} type="button">
      <span aria-hidden="true">?</span> {guide.title}
    </button>
  )
  return (
    <>
      {onList ? <div className="kc-help__bar">{button}</div> : button}
      {open && mounted
        ? createPortal(
            <div className="kc-help" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)} role="presentation">
              <div aria-labelledby="kc-help-title" aria-modal="true" className="kc-help__box" role="dialog">
                <div className="kc-help__head">
                  <h2 id="kc-help-title">{guide.title}</h2>
                  <button aria-label="Close" className="kc-help__close" onClick={() => setOpen(false)} type="button">
                    ×
                  </button>
                </div>
                <div className="kc-help__body">{guide.body}</div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
