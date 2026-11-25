'use client'

import { BlockCollapsible } from '@payloadcms/richtext-lexical/client'
import { useAllFormFields } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import React, { useMemo } from 'react'

import type { Field } from 'payload'

import { blockEntry } from './registry'
import './blocks.css'

/**
 * While a block is edited, Payload's form state gives an array field as its row count (a number)
 * until it has rows, and empty uploads / relationships as null. Components expect arrays, so the
 * values are reshaped along the block's field config: arrays and blocks are always arrays, groups
 * objects, and hasMany fields arrays.
 */
function normalize(fields: Field[], value: Record<string, unknown> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(value ?? {}) }
  for (const f of fields) {
    // Layout-only fields (row, collapsible, tabs) keep their children at the same level.
    if (!('name' in f) || !f.name) {
      const children = 'fields' in f && Array.isArray(f.fields) ? f.fields : 'tabs' in f && Array.isArray(f.tabs) ? f.tabs.flatMap((t) => t.fields) : []
      Object.assign(out, normalize(children as Field[], out))
      continue
    }
    const v = out[f.name]
    if (f.type === 'array') {
      out[f.name] = Array.isArray(v) ? v.map((row) => normalize(f.fields, row as Record<string, unknown>)) : []
    } else if (f.type === 'blocks') {
      out[f.name] = Array.isArray(v) ? v : []
    } else if (f.type === 'group') {
      out[f.name] = normalize(f.fields, v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
    } else if ((f.type === 'relationship' || f.type === 'upload' || f.type === 'select' || f.type === 'text' || f.type === 'number') && 'hasMany' in f && f.hasMany) {
      out[f.name] = Array.isArray(v) ? v : v == null || v === '' || typeof v === 'number' ? [] : [v]
    }
  }
  return out
}

/** A block that fails to render shows a note instead of breaking the whole editor. */
class PreviewBoundary extends React.Component<{ children: React.ReactNode; resetKey: string }, { error: string | null }> {
  state = { error: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    return this.state.error ? <p className="kb-preview__error">This block could not be shown ({this.state.error}). Use Edit to check its fields.</p> : this.props.children
  }
}

/**
 * The editor view of every registry block (admin.components.Block): the block's own Component,
 * fed with the values being edited, inside Payload's block frame (Edit opens the fields, Remove
 * deletes it). The same Component renders it on the website, so both look the same.
 */
export function BlockPreview({ blockType }: { blockType?: string }) {
  const [fields] = useAllFormFields()
  const raw = useMemo(() => reduceFieldsToValues(fields, true) as Record<string, unknown>, [fields])
  const entry = blockEntry(blockType ?? String(raw.blockType ?? ''))
  const data = useMemo(() => (entry ? normalize(entry.fields, raw) : raw), [entry, raw])

  return (
    <BlockCollapsible>
      <div className="kb-preview">
        <PreviewBoundary resetKey={JSON.stringify(data)}>
          {entry ? <entry.Component {...data} /> : <p>Unknown block “{blockType}”.</p>}
        </PreviewBoundary>
      </div>
    </BlockCollapsible>
  )
}
