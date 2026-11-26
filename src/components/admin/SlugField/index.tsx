'use client'

import type { TextFieldClientComponent } from 'payload'

import { FieldLabel, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import './index.scss'

/** WordPress-style slug: lower case, accents removed, anything else becomes "-". */
export const toSlug = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200)

/**
 * The sidebar's "Slug": one line with the page's address and an Edit button; the editing happens in
 * a roomy popup (wide input, "Generate from title", full URL preview), not in the cramped sidebar.
 * Keeps Payload's slug behaviour: the hidden "generateSlug" switch keeps the slug in step with the
 * title until someone sets it by hand (Save with a typed slug turns that off; Generate turns it on).
 */
export const SlugField: TextFieldClientComponent = (props) => {
  const { field, path, readOnly } = props
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const checkboxPath = path.replace(/[^.]+$/, 'generateSlug')
  const { value: auto, setValue: setAuto } = useField<boolean>({ path: checkboxPath })
  const title = useFormFields(([fields]) => fields.title?.value as string | undefined)
  const { id, collectionSlug, lastUpdateTime } = useDocumentInfo()

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [base, setBase] = useState<{ prefix: string; published: boolean } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const label = typeof field.label === 'string' ? field.label : 'Slug'

  // Where the slug sits in the page's address (e.g. "/blogs/" + slug + "/"), from its saved draft.
  useEffect(() => {
    if (!id || !collectionSlug) return setBase(null)
    let alive = true
    fetch(`/next/public-url?collection=${encodeURIComponent(collectionSlug)}&id=${encodeURIComponent(String(id))}&draft=1`, { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { path: string | null; draftPath: string | null } | null) => {
        if (!alive || !d?.draftPath) return
        const parts = d.draftPath.replace(/\/$/, '').split('/')
        parts.pop()
        setBase({ prefix: `${parts.join('/')}/`, published: Boolean(d.path) })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [id, collectionSlug, lastUpdateTime])

  useEffect(() => {
    if (!open) return
    setTimeout(() => input.current?.select(), 30)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const origin = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '') : ''
  const urlFor = (slug: string) => (base ? `${origin}${base.prefix}${slug ? `${slug}/` : ''}` : null)
  const current = value || ''

  const save = () => {
    const next = toSlug(draft)
    if (!next) return
    if (next !== current) {
      setValue(next)
      // Typed by hand: stop following the title from now on.
      if (next !== toSlug(title ?? '')) setAuto(false)
    }
    setOpen(false)
  }

  return (
    <div className={`field-type text kc-slug${showError ? ' error' : ''}`}>
      <FieldLabel label={label} path={path} required={field.required} />
      <div className="kc-slug__line">
        <button
          className="kc-slug__value"
          disabled={readOnly}
          onClick={() => {
            setDraft(current)
            setOpen(true)
          }}
          title={urlFor(current) ?? current}
          type="button"
        >
          {current || <em>(not set yet)</em>}
        </button>
        {!readOnly ? (
          <button
            aria-label="Edit the URL slug"
            className="kc-slug__edit"
            onClick={() => {
              setDraft(current)
              setOpen(true)
            }}
            type="button"
          >
            Edit
          </button>
        ) : null}
      </div>
      {auto ? <p className="kc-slug__hint">Follows the title until you edit it.</p> : null}
      {showError && errorMessage ? <div className="field-error">{errorMessage}</div> : null}

      {open
        ? createPortal(
            <div className="kc-slug-dialog" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)} role="presentation">
              <form
                aria-labelledby="kc-slug-title"
                aria-modal="true"
                className="kc-slug-dialog__box"
                onSubmit={(e) => {
                  e.preventDefault()
                  save()
                }}
                role="dialog"
              >
                <h2 id="kc-slug-title">Edit URL</h2>
                <label className="kc-slug-dialog__label" htmlFor="kc-slug-input">
                  URL slug
                </label>
                <input
                  autoComplete="off"
                  className="kc-slug-dialog__input"
                  id="kc-slug-input"
                  onChange={(e) => setDraft(e.target.value)}
                  ref={input}
                  spellCheck={false}
                  value={draft}
                />
                <p className="kc-slug-dialog__help">
                  The last part of the address: lower-case words separated by hyphens. Spaces and symbols are changed for you.
                </p>
                <div className="kc-slug-dialog__preview">
                  <span>Address</span>
                  <code>{urlFor(toSlug(draft)) ?? `…/${toSlug(draft)}/`}</code>
                </div>
                {base?.published && toSlug(draft) !== current ? (
                  <p className="kc-slug-dialog__warn">
                    This page is live. Changing its address breaks links to the old one: when you publish, you will be offered a redirect from the old
                    address.
                  </p>
                ) : null}
                <div className="kc-slug-dialog__actions">
                  <button className="kc-slug-dialog__primary" disabled={!toSlug(draft)} type="submit">
                    Save
                  </button>
                  <button className="kc-slug-dialog__secondary" onClick={() => setOpen(false)} type="button">
                    Cancel
                  </button>
                  <button
                    className="kc-slug-dialog__link"
                    disabled={!title}
                    onClick={() => {
                      setDraft(toSlug(title ?? ''))
                      setAuto(true)
                    }}
                    type="button"
                  >
                    Generate from title
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
