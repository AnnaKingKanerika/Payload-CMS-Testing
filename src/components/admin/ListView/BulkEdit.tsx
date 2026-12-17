'use client'

import React, { useState } from 'react'

import type { ListData, Row } from './shared'

const cls = 'kc-wplist'

/** What Bulk Edit changes. A field left out stays as it is on every item. */
export type BulkEditValues = {
  status?: 'published' | 'draft'
  /** User id; '' = no author. */
  author?: string
  /** Category ids added to each item (its other categories stay). */
  addCategories?: string[]
  /** Tag names, separated by commas, added to each item. */
  addTags?: string
  /** Pages: parent page id; '' = no parent. */
  parent?: string
  /** Pages: Template key (src/lib/site/pageTemplates.ts). */
  template?: string
}

const NO_CHANGE = '__no_change__'

/**
 * WordPress's Bulk Edit: the selected items (removable from the list), then fields that start at
 * "— No Change —". Categories and tags are added to what each item already has.
 */
export function BulkEdit({
  rows,
  busy,
  options,
  onRemove,
  onSave,
  onCancel,
}: {
  rows: Row[]
  busy: boolean
  options: ListData['quickEdit']
  onRemove: (id: string) => void
  onSave: (v: BulkEditValues) => void
  onCancel: () => void
}) {
  const [status, setStatus] = useState(NO_CHANGE)
  const [author, setAuthor] = useState(NO_CHANGE)
  const [parent, setParent] = useState(NO_CHANGE)
  const [template, setTemplate] = useState(NO_CHANGE)
  const [categories, setCategories] = useState<string[]>([])
  const [tags, setTags] = useState('')

  const first = rows[0]
  const showAuthor = Boolean(options.authors) && first?.author !== undefined
  const showParent = Boolean(options.parents) && first?.parent !== undefined
  const showTemplate = Boolean(options.templates)
  const showCategories = Boolean(options.categories) && Boolean(first && 'categories' in first.terms)
  const showTags = options.hasTags && Boolean(first && 'tags' in first.terms)
  // A page cannot sit under itself.
  const ids = new Set(rows.map((r) => r.id))
  const parentChoices = (options.parents ?? []).filter((p) => !ids.has(p.id))

  const values: BulkEditValues = {
    ...(status !== NO_CHANGE ? { status: status as BulkEditValues['status'] } : {}),
    ...(showAuthor && author !== NO_CHANGE ? { author } : {}),
    ...(showParent && parent !== NO_CHANGE ? { parent } : {}),
    ...(showTemplate && template !== NO_CHANGE ? { template } : {}),
    ...(showCategories && categories.length ? { addCategories: categories } : {}),
    ...(showTags && tags.trim() ? { addTags: tags } : {}),
  }
  const nothing = Object.keys(values).length === 0

  const noChange = <option value={NO_CHANGE}>— No Change —</option>

  return (
    <form
      className={`${cls}__quick ${cls}__bulk`}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      onSubmit={(e) => {
        e.preventDefault()
        if (!nothing && rows.length) onSave(values)
      }}
    >
      <fieldset className={`${cls}__bulk-grid`}>
        <legend>Bulk Edit</legend>
        <div className={`${cls}__quick-field`} role="group" aria-label="Selected items">
          <span>
            {rows.length} selected
          </span>
          <ul className={`${cls}__bulk-titles`}>
            {rows.map((r) => (
              <li key={r.id}>
                <button aria-label={`Remove ${r.title} from Bulk Edit`} className={`${cls}__bulk-remove`} disabled={busy} onClick={() => onRemove(r.id)} type="button">
                  ×
                </button>
                {r.title}
              </li>
            ))}
          </ul>
        </div>
        {showCategories ? (
          <div className={`${cls}__quick-field`} role="group" aria-label="Add categories">
            <span>Add Categories</span>
            <div className={`${cls}__quick-cats`}>
              {(options.categories ?? []).map((c) => (
                <label key={c.id}>
                  <input
                    checked={categories.includes(c.id)}
                    onChange={(e) => setCategories((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))}
                    type="checkbox"
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </div>
        ) : null}
        <div className={`${cls}__bulk-fields`}>
          {showTags ? (
            <label>
              <span>Add Tags (separate with commas)</span>
              <input onChange={(e) => setTags(e.target.value)} value={tags} />
            </label>
          ) : null}
          {showAuthor ? (
            <label>
              <span>Author</span>
              <select onChange={(e) => setAuthor(e.target.value)} value={author}>
                {noChange}
                <option value="">— No author —</option>
                {(options.authors ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {showParent ? (
            <label>
              <span>Parent</span>
              <select onChange={(e) => setParent(e.target.value)} value={parent}>
                {noChange}
                <option value="">(no parent)</option>
                {parentChoices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {showTemplate ? (
            <label>
              <span>Template</span>
              <select onChange={(e) => setTemplate(e.target.value)} value={template}>
                {noChange}
                {(options.templates ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label>
            <span>Status</span>
            <select onChange={(e) => setStatus(e.target.value)} value={status}>
              {noChange}
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </div>
      </fieldset>
      <p className={`${cls}__quick-note`}>
        {nothing
          ? 'Pick at least one change.'
          : status === 'published'
            ? 'Published: any saved, unpublished edits of these items go live too. A schedule is dropped.'
            : status === 'draft'
              ? 'Draft: these items are taken off the website. A schedule is dropped.'
              : 'Status stays as it is. A live item with unpublished edits gets the change in those edits (live after its next Publish).'}
      </p>
      <div className={`${cls}__quick-actions`}>
        <button className={`${cls}__button`} disabled={busy || nothing || !rows.length} type="submit">
          Update
        </button>
        <button className={`${cls}__button ${cls}__button--secondary`} disabled={busy} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  )
}
