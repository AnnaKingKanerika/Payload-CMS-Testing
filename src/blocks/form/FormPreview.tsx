'use client'

import React, { useEffect, useState } from 'react'

type Ref = number | { id: number; title?: string } | null | undefined
type FormDoc = { id: number; title?: string; fields?: { blockType: string; label?: string | null; name?: string }[] }

/**
 * Editor view of a "Form" block: the chosen Form Builder form's name and fields, and a link to
 * edit it in Payload Form → All Forms. The website draws the real form (src/components/site/FormBlock.tsx).
 */
export function FormPreview({ form, heading }: { form?: Ref; heading?: string | null }) {
  const id = form && typeof form === 'object' ? form.id : form
  const [doc, setDoc] = useState<FormDoc | null>(null)
  useEffect(() => {
    if (!id) return setDoc(null)
    let live = true
    fetch(`/api/forms/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setDoc(d))
      .catch(() => live && setDoc(null))
    return () => {
      live = false
    }
  }, [id])

  if (!id) return <div className="kb-form-preview kb-form-preview--empty">Choose a form (Payload Form → All Forms) in this block’s settings.</div>
  return (
    <div className="kb-form-preview">
      {heading ? <p className="kb-form-preview__heading">{heading}</p> : null}
      <p className="kb-form-preview__title">
        Form: <strong>{doc?.title ?? `#${id}`}</strong>{' '}
        <a href={`/admin/collections/forms/${id}`} rel="noreferrer" target="_blank">
          Edit form
        </a>
      </p>
      <ul className="kb-form-preview__fields">
        {(doc?.fields ?? [])
          .filter((f) => f.blockType !== 'message')
          .map((f, i) => (
            <li key={(f.name ?? '') + i}>{f.label || f.name}</li>
          ))}
      </ul>
    </div>
  )
}
