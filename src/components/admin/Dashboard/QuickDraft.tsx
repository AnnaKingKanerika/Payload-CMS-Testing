'use client'

import React, { useState } from 'react'

export type DraftItem = { id: number | string; title: string; editUrl: string; when: string; snippet: string }

type Props = {
  /** REST API base, e.g. /api. The post is saved with the user's own session (their access rules). */
  apiRoute: string
  adminRoute: string
  userId: number | string
  initialDrafts: DraftItem[]
}

/** The text as Lexical content: one paragraph per line, as WordPress's Quick Draft. */
const toLexical = (text: string) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: 'ltr',
        textFormat: 0,
        textStyle: '',
        children: [{ type: 'text', text: line, format: 0, style: '', mode: 'normal', detail: 0, version: 1 }],
      })),
  },
})

/** The first ten words, as WordPress's draft list. */
export const shorten = (text: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean)
  return words.length > 10 ? `${words.slice(0, 10).join(' ')}…` : words.join(' ')
}

/** WordPress Dashboard → Quick Draft: title + text saved as a draft post, then "Your Recent Drafts". */
export function QuickDraftForm({ apiRoute, adminRoute, userId, initialDrafts }: Props) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<DraftItem | null>(null)
  const [drafts, setDrafts] = useState(initialDrafts)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Add a title first.')
      return
    }
    setSaving(true)
    setError(null)
    setSaved(null)
    try {
      const res = await fetch(`${apiRoute}/posts?draft=true&depth=0`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          ...(content.trim() ? { content: toLexical(content) } : {}),
          author: userId,
          _status: 'draft',
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        doc?: { id: number | string; title?: string }
        errors?: { message?: string }[]
        message?: string
      }
      if (!res.ok || !json.doc) throw new Error(json.errors?.[0]?.message || json.message || `Could not save (${res.status}).`)
      const item: DraftItem = {
        id: json.doc.id,
        title: json.doc.title || title.trim(),
        editUrl: `${adminRoute}/collections/posts/${json.doc.id}`,
        when: 'Just now',
        snippet: shorten(content),
      }
      setDrafts((list) => [item, ...list.filter((d) => d.id !== item.id)].slice(0, 5))
      setSaved(item)
      setTitle('')
      setContent('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the draft.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="kc-quick-draft">
      <form className="kc-quick-draft__form" onSubmit={submit}>
        <label className="kc-quick-draft__label" htmlFor="kc-quick-draft-title">
          Title
        </label>
        <input
          className="kc-quick-draft__input"
          id="kc-quick-draft-title"
          maxLength={300}
          onChange={(e) => setTitle(e.target.value)}
          type="text"
          value={title}
        />
        <label className="kc-quick-draft__label" htmlFor="kc-quick-draft-content">
          Content
        </label>
        <textarea
          className="kc-quick-draft__input"
          id="kc-quick-draft-content"
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's on your mind?"
          rows={4}
          value={content}
        />
        <div className="kc-quick-draft__actions">
          <button className="kc-actions__btn" disabled={saving} type="submit">
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          {saved && (
            <span className="kc-quick-draft__saved" role="status">
              Draft saved. <a href={saved.editUrl}>Edit draft</a>
            </span>
          )}
          {error && (
            <span className="kc-quick-draft__error" role="alert">
              {error}
            </span>
          )}
        </div>
      </form>

      <div className="kc-section-head">
        <h3 className="kc-section-head__title">Your Recent Drafts</h3>
        {drafts.length > 0 && (
          <a href={`${adminRoute}/collections/posts?status=draft&author=${encodeURIComponent(String(userId))}`}>View all drafts</a>
        )}
      </div>
      {drafts.length ? (
        <ul className="kc-list">
          {drafts.map((d) => (
            <li className="kc-list__item" key={String(d.id)}>
              <a className="kc-list__title" href={d.editUrl}>
                {d.title}
              </a>
              <div className="kc-list__meta">
                <span>{d.when}</span>
              </div>
              {d.snippet && <p className="kc-quick-draft__snippet">{d.snippet}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="kc-empty">No drafts yet.</p>
      )}
    </div>
  )
}
