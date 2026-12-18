'use client'

import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { type JSXConvertersFunction, RichText } from '@payloadcms/richtext-lexical/react'
import React, { useEffect, useState } from 'react'

import { BLOCK_REGISTRY } from '../registry'

type Ref = number | { id: number; title?: string } | null | undefined
type SectionRow = { blockType?: string; heading?: string | null; title?: string | null }
type Template = { id: number; title?: string; _status?: string; block?: { content?: unknown; sections?: SectionRow[] | null } | null }

/** "contactSection" → "Contact section". */
const sectionName = (t = '') => (t.charAt(0).toUpperCase() + t.slice(1)).replace(/([a-z])([A-Z])/g, (_, a: string, b: string) => `${a} ${b.toLowerCase()}`)

/** The blocks inside a reusable block, drawn with their registry Components. */
const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  blocks: Object.fromEntries(
    BLOCK_REGISTRY.filter((e) => e.kind === 'block' && e.slug !== 'reusable').map((e) => [
      e.slug,
      ({ node }: { node: { fields: Record<string, unknown> } }) => {
        const C = (e as { Component: React.ComponentType<Record<string, unknown>> }).Component
        return <C {...node.fields} />
      },
    ]),
  ),
})

/**
 * Editor view of a "Reusable block": the current content of the Reuse Template it points to,
 * and a link to edit that template (the change shows on every page using it).
 */
export function ReusablePreview({ template }: { template?: Ref }) {
  const id = template && typeof template === 'object' ? template.id : template
  const [doc, setDoc] = useState<Template | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!id) return
    let alive = true
    setError(false)
    fetch(`/api/reuse-templates/${id}?depth=2&draft=true`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Template) => alive && setDoc(d))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [id])

  if (!id) return <p className="kb-reusable__empty">Choose the reusable block with “Edit”.</p>
  if (error) return <p className="kb-reusable__empty">This reusable block could not be loaded (deleted?).</p>
  if (!doc) return <p className="kb-reusable__empty">Loading…</p>

  return (
    <div className="kb-reusable kb-reusable--editor">
      <div className="kb-reusable__bar">
        <span>
          Reusable block: <strong>{doc.title}</strong>
          {doc._status !== 'published' ? <em> (not published yet: hidden on the website)</em> : null}
        </span>
        <a href={`/admin/collections/reuse-templates/${doc.id}`} rel="noopener" target="_blank">
          Edit reusable block ↗
        </a>
      </div>
      {/* Sections are drawn on the website only (server sections): listed here by name and heading. */}
      {doc.block?.sections?.length ? (
        <ul className="kb-reusable__sections-list">
          {doc.block.sections.map((s, i) => (
            <li key={i}>
              <strong>{sectionName(s.blockType)}</strong>
              {s.heading || s.title ? ` · ${s.heading || s.title}` : ''}
            </li>
          ))}
        </ul>
      ) : null}
      {doc.block?.content ? <RichText converters={converters} data={doc.block.content as SerializedEditorState} /> : null}
    </div>
  )
}
