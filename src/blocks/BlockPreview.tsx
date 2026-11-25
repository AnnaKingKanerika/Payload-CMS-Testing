'use client'

import { BlockCollapsible } from '@payloadcms/richtext-lexical/client'
import { useAllFormFields } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import React, { useMemo } from 'react'

import { blockEntry } from './registry'
import './blocks.css'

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
  const data = useMemo(() => reduceFieldsToValues(fields, true) as Record<string, unknown>, [fields])
  const entry = blockEntry(blockType ?? String(data.blockType ?? ''))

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
