'use client'

import { Pill, useFormFields } from '@payloadcms/ui'
import React from 'react'

import { WIDGET_TYPES } from '../../../elementor/widgetTypes'

/** Plain text of a value that may hold HTML, cut to one short line. */
const short = (v: unknown, max = 70): string => {
  const t =
    typeof v === 'string'
      ? v
          .replace(/<[^>]*>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      : ''
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

const Label = ({ kind, text }: { kind: string; text: string }) => (
  <span className="kc-el-label">
    <Pill pillStyle="white" size="small">
      {kind}
    </Pill>
    {text ? <span className="kc-el-label__text">{text}</span> : null}
  </span>
)

/**
 * Header of a widget in an Elementor layout (pages, Reuse Templates): what it is and what it says,
 * e.g. "Heading · Let's Transform Your Business", instead of "Layout widget · Untitled".
 */
export function ElWidgetLabel() {
  const type = useFormFields(([f]) => f.widgetType?.value as string | undefined)
  const title = useFormFields(([f]) => f.title?.value)
  const description = useFormFields(([f]) => f.description?.value)
  const html = useFormFields(([f]) => f.html?.value)
  const items = useFormFields(([f]) => f.items?.rows?.length ?? 0)
  const text =
    short(title) ||
    short(description) ||
    (items ? `${items} item${items === 1 ? '' : 's'}` : '') ||
    short(html)
  return <Label kind={(type && WIDGET_TYPES[type]) || 'Widget'} text={text} />
}

/** Header of a container: "Container", with its anchor id when it has one. */
export function ElContainerLabel() {
  const htmlId = useFormFields(([f]) => f.htmlId?.value as string | undefined)
  const tag = useFormFields(([f]) => f.tag?.value as string | undefined)
  const kind = tag === 'a' ? 'Link box' : 'Container'
  return <Label kind={kind} text={htmlId ? `#${htmlId}` : ''} />
}
