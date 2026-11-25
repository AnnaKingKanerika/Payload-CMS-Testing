import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { safeColor } from '../fields'
import { TabsClient } from './design.tabs'

/**
 * Components of the Design blocks (WordPress Group, Columns, Row, Stack, Grid, Tabs, Accordion,
 * Buttons, Spacer). Plain props, no hooks (Tabs' switching is in design.tabs.tsx): the same
 * component draws the block on the website (RichText.tsx) and in the editor preview.
 */

type Rich = unknown
const hasRich = (v: Rich) => Boolean((v as { root?: { children?: unknown[] } } | null)?.root?.children?.length)

/** The rich text inside a block (Payload's default converters, as in Callout). */
function Content({ data, empty = 'Add content with “Edit”.' }: { data: Rich; empty?: string }) {
  return hasRich(data) ? (
    <RichText className="kb-d__rich" data={data as SerializedEditorState} disableContainer={false} />
  ) : (
    <p className="kb-d__empty">{empty}</p>
  )
}

const GAPS: Record<string, string> = { none: '0', small: '12px', medium: '24px', large: '40px' }
const gapOf = (g?: string | null) => GAPS[g || 'medium'] ?? GAPS.medium
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && v >= min && v <= max ? v : undefined)

// ---------------------------------------------------------------------------------------------
// Group: a box around content with its own colours, border, corners and padding.

export type GroupProps = {
  content?: Rich
  backgroundColor?: string | null
  textColor?: string | null
  borderColor?: string | null
  borderWidth?: number | null
  radius?: number | null
  padding?: string | null
}

const PADDING: Record<string, string> = { none: '0', small: '16px', medium: '28px', large: '48px' }

export function Group({ content, backgroundColor, textColor, borderColor, borderWidth, radius, padding }: GroupProps) {
  const bw = num(borderWidth, 0, 20) ?? (safeColor(borderColor) ? 1 : 0)
  const style = {
    background: safeColor(backgroundColor),
    color: safeColor(textColor),
    border: bw ? `${bw}px solid ${safeColor(borderColor) ?? '#d0dae3'}` : undefined,
    borderRadius: num(radius, 0, 80) !== undefined ? `${radius}px` : undefined,
    padding: PADDING[padding || 'medium'] ?? PADDING.medium,
  } as React.CSSProperties
  return (
    <div className="kb-group" style={style}>
      <Content data={content} />
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Columns: side by side on desktop, one under the other on phones (unless turned off).

export type ColumnsProps = {
  columns?: { width?: number | null; content?: Rich; id?: string | null }[] | null
  gap?: string | null
  verticalAlign?: string | null
  stackOnMobile?: boolean | null
}

export function Columns({ columns, gap, verticalAlign, stackOnMobile }: ColumnsProps) {
  const cols = columns?.length ? columns : [{ content: null }, { content: null }]
  const style = { '--kb-gap': gapOf(gap), alignItems: verticalAlign || 'flex-start' } as React.CSSProperties
  return (
    <div className={`kb-columns${stackOnMobile === false ? '' : ' kb-columns--stack'}`} style={style}>
      {cols.map((c, i) => (
        <div className="kb-columns__col" key={c.id ?? i} style={num(c.width, 5, 100) ? { flex: `0 0 calc(${c.width}% - var(--kb-gap) * ${(cols.length - 1) / cols.length})` } : undefined}>
          <Content data={c.content} />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Row and Stack: items next to each other (Row) or one under the other (Stack).

type Items = { content?: Rich; id?: string | null }[] | null

export type RowProps = { items?: Items; gap?: string | null; justify?: string | null; align?: string | null; wrap?: boolean | null }

export function Row({ items, gap, justify, align, wrap }: RowProps) {
  const list = items?.length ? items : [{ content: null }, { content: null }]
  return (
    <div
      className="kb-row"
      style={{ gap: gapOf(gap), justifyContent: justify || 'flex-start', alignItems: align || 'center', flexWrap: wrap === false ? 'nowrap' : 'wrap' }}
    >
      {list.map((it, i) => (
        <div className="kb-row__item" key={it.id ?? i}>
          <Content data={it.content} />
        </div>
      ))}
    </div>
  )
}

export type StackProps = { items?: Items; gap?: string | null; align?: string | null }

export function Stack({ items, gap, align }: StackProps) {
  const list = items?.length ? items : [{ content: null }, { content: null }]
  return (
    <div className="kb-stack" style={{ gap: gapOf(gap), alignItems: align || 'stretch' }}>
      {list.map((it, i) => (
        <div className="kb-stack__item" key={it.id ?? i}>
          <Content data={it.content} />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Grid: equal cells, 2–4 per row (fewer on tablet / phone).

export type GridProps = { items?: Items; columns?: string | null; columnsMobile?: string | null; gap?: string | null }

export function Grid({ items, columns, columnsMobile, gap }: GridProps) {
  const list = items?.length ? items : [{ content: null }, { content: null }, { content: null }]
  const style = {
    '--kb-grid-cols': Number(columns) || 3,
    '--kb-grid-cols-m': Number(columnsMobile) || 1,
    gap: gapOf(gap),
  } as React.CSSProperties
  return (
    <div className="kb-grid" style={style}>
      {list.map((it, i) => (
        <div className="kb-grid__item" key={it.id ?? i}>
          <Content data={it.content} />
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Accordion: questions / titles that open to show their content (<details>: works without JavaScript).

export type AccordionProps = {
  items?: { title?: string | null; content?: Rich; id?: string | null }[] | null
  openFirst?: boolean | null
  oneAtATime?: boolean | null
}

export function Accordion({ items, openFirst, oneAtATime }: AccordionProps) {
  const list = items?.length ? items : [{ title: 'Accordion item', content: null }]
  // Same `name` on every item: the browser keeps only one open at a time.
  const group = oneAtATime ? `kb-acc-${list.map((i) => i.id ?? i.title ?? '').join('-').slice(0, 40)}` : undefined
  return (
    <div className="kb-accordion">
      {list.map((it, i) => (
        <details className="kb-accordion__item" key={it.id ?? i} name={group} open={openFirst && i === 0 ? true : undefined}>
          <summary className="kb-accordion__title">
            <span>{it.title || `Item ${i + 1}`}</span>
            <svg aria-hidden="true" className="kb-accordion__icon" fill="none" height="18" viewBox="0 0 24 24" width="18">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </summary>
          <div className="kb-accordion__body">
            <Content data={it.content} />
          </div>
        </details>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Tabs: tab buttons above, one panel shown at a time.

export type TabsProps = { tabs?: { label?: string | null; content?: Rich; id?: string | null }[] | null; style?: string | null }

export function Tabs({ tabs, style }: TabsProps) {
  const list = tabs?.length ? tabs : [{ label: 'Tab 1', content: null }]
  return (
    <TabsClient
      labels={list.map((t, i) => t.label || `Tab ${i + 1}`)}
      panels={list.map((t, i) => (
        <Content data={t.content} key={t.id ?? i} />
      ))}
      variant={style === 'pills' ? 'pills' : 'underline'}
    />
  )
}

// ---------------------------------------------------------------------------------------------
// Buttons: one or more links styled as the site's buttons.

export type ButtonsProps = {
  buttons?: { label?: string | null; url?: string | null; newTab?: boolean | null; style?: string | null; id?: string | null }[] | null
  align?: string | null
}

const isExternal = (url: string) => /^https?:\/\//i.test(url) && !/^https?:\/\/(www\.)?kanerika\.com/i.test(url)

export function Buttons({ buttons, align }: ButtonsProps) {
  const list = (buttons ?? []).filter((b) => b.label)
  if (!list.length) return <p className="kb-d__empty">Add buttons with “Edit”.</p>
  return (
    <div className="kb-buttons" style={{ justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start' }}>
      {list.map((b, i) => {
        const url = b.url || '#'
        const newTab = b.newTab ?? isExternal(url)
        return (
          <a
            className={`kb-btn kb-btn--${b.style || 'gradient'}`}
            href={url}
            key={b.id ?? i}
            rel={newTab ? 'noopener noreferrer' : undefined}
            target={newTab ? '_blank' : undefined}
          >
            <span>{b.label}</span>
            <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 14" width="16">
              <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          </a>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// Spacer: empty space, its own height on phones.

export type SpacerProps = { height?: number | null; heightMobile?: number | null }

export function Spacer({ height, heightMobile }: SpacerProps) {
  const h = num(height, 0, 400) ?? 40
  const m = num(heightMobile, 0, 400) ?? h
  return <div aria-hidden="true" className="kb-spacer" style={{ '--kb-sp': `${h}px`, '--kb-sp-m': `${m}px` } as React.CSSProperties} />
}
