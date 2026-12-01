'use client'

import { useField } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './styles.scss'

type Tag = { id: number; name: string; count: number }

/**
 * Under a post's Tags field: "Choose from the most used tags" (as WordPress). Opens a list of the
 * tags other posts use most; a click adds one to the post, so people reuse tags instead of making
 * near-duplicates. Typing in the Tags field above still searches every tag.
 */
export function TagSuggestions() {
  const { value, setValue } = useField<(number | { id: number })[] | null>({ path: 'tags' })
  const [open, setOpen] = useState(false)
  const [tags, setTags] = useState<Tag[] | null>(null)

  useEffect(() => {
    if (!open || tags) return
    fetch('/next/tag-suggestions', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { tags: [] }))
      .then((d: { tags?: Tag[] }) => setTags(d.tags ?? []))
      .catch(() => setTags([]))
  }, [open, tags])

  const chosen = new Set((value ?? []).map((v) => (typeof v === 'number' ? v : v.id)))
  const offer = (tags ?? []).filter((t) => !chosen.has(t.id))

  return (
    <div className="kc-tag-suggest">
      <button aria-expanded={open} className="kc-tag-suggest__toggle" onClick={() => setOpen((o) => !o)} type="button">
        Choose from the most used tags
      </button>
      {open ? (
        tags === null ? (
          <p className="kc-tag-suggest__note">Loading…</p>
        ) : offer.length ? (
          <ul className="kc-tag-suggest__list">
            {offer.map((t) => (
              <li key={t.id}>
                <button
                  className="kc-tag-suggest__tag"
                  onClick={() => setValue([...(value ?? []).map((v) => (typeof v === 'number' ? v : v.id)), t.id])}
                  title={`Used in ${t.count} post${t.count === 1 ? '' : 's'}: click to add`}
                  type="button"
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="kc-tag-suggest__note">{tags.length ? 'All of the most used tags are on this post.' : 'No tags are used yet.'}</p>
        )
      ) : null}
    </div>
  )
}
