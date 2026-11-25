import { RichText } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

/** Colour presets of the coloured sections (taken from the boxes on kanerika.com's blog posts). */
export const CALLOUT_COLORS = [
  { label: 'Amber (TL;DR)', value: 'amber' },
  { label: 'Blue', value: 'blue' },
  { label: 'Purple', value: 'purple' },
  { label: 'Green', value: 'green' },
  { label: 'Grey', value: 'grey' },
] as const

export type CalloutProps = {
  color?: string | null
  label?: string | null
  content?: unknown
}

/**
 * Callout: a coloured section with a label and text, like the "TL;DR" box of kanerika.com's posts
 * (coloured left border, tinted background). Website and editor preview.
 */
export function Callout({ color, label, content }: CalloutProps) {
  const hasContent = Boolean((content as { root?: { children?: unknown[] } } | null)?.root?.children?.length)
  return (
    <aside className={`kb-callout kb-callout--${color || 'amber'}`}>
      {label ? <p className="kb-callout__label">{label}</p> : null}
      {hasContent ? (
        <RichText className="kb-callout__body" data={content as SerializedEditorState} disableContainer={false} />
      ) : (
        <p className="kb-callout__empty">Add the text with “Edit”.</p>
      )}
    </aside>
  )
}
