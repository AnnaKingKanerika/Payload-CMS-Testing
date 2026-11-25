import { RichText } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

import { safeColor } from '../../fields'
import { CopyButton } from './CopyButton'
import { latexToMathML } from './latex'

/**
 * Components of the custom "Text" blocks (src/blocks/library/text.ts). Plain props, no hooks:
 * the same component draws the block on the website (RichText.tsx) and in the editor preview.
 */

const hasRich = (v: unknown) => Boolean((v as { root?: { children?: unknown[] } } | null)?.root?.children?.length)
const Empty = ({ what }: { what: string }) => <p className="kb-empty">Add the {what} with “Edit”.</p>

export const CODE_LANGUAGES = [
  { label: 'Plain text', value: 'text' },
  { label: 'SQL', value: 'sql' },
  { label: 'Python', value: 'python' },
  { label: 'JavaScript', value: 'javascript' },
  { label: 'TypeScript', value: 'typescript' },
  { label: 'JSON', value: 'json' },
  { label: 'HTML', value: 'html' },
  { label: 'CSS', value: 'css' },
  { label: 'Bash / Shell', value: 'bash' },
  { label: 'PowerShell', value: 'powershell' },
  { label: 'YAML', value: 'yaml' },
  { label: 'DAX', value: 'dax' },
  { label: 'Power Query (M)', value: 'powerquery' },
  { label: 'Scala', value: 'scala' },
  { label: 'Java', value: 'java' },
  { label: 'C#', value: 'csharp' },
] as const

export type CodeProps = { language?: string | null; code?: string | null; caption?: string | null }

/** Code: a dark panel with the language and a Copy button; the code keeps its spacing. */
export function CodeBlock({ language, code, caption }: CodeProps) {
  if (!code?.trim()) return <Empty what="code" />
  const lang = CODE_LANGUAGES.find((l) => l.value === language)
  return (
    <figure className="kb-code">
      <div className="kb-code__bar">
        <span className="kb-code__lang">{lang?.label ?? 'Code'}</span>
        <CopyButton text={code} />
      </div>
      <pre className="kb-code__pre">
        <code className={`language-${language || 'text'}`}>{code}</code>
      </pre>
      {caption ? <figcaption className="kb-code__caption">{caption}</figcaption> : null}
    </figure>
  )
}

export type DetailsProps = { summary?: string | null; content?: unknown; open?: boolean | null }

/** Details: a question / title that opens to show the text (HTML <details>, works without JavaScript). */
export function DetailsBlock({ summary, content, open }: DetailsProps) {
  return (
    <details className="kb-details" open={open || undefined}>
      <summary className="kb-details__summary">{summary || 'Details'}</summary>
      <div className="kb-details__body">
        {hasRich(content) ? <RichText data={content as SerializedEditorState} disableContainer={false} /> : <Empty what="text" />}
      </div>
    </details>
  )
}

export type MathProps = { latex?: string | null; display?: 'block' | 'inline' | null; caption?: string | null }

/** Math: a LaTeX formula shown as MathML (the browser draws it; no extra scripts or fonts). */
export function MathBlock({ latex, caption }: MathProps) {
  if (!latex?.trim()) return <Empty what="formula" />
  const mathml = latexToMathML(latex, true)
  return (
    <figure className="kb-math">
      <div className="kb-math__formula" dangerouslySetInnerHTML={{ __html: mathml }} />
      {caption ? <figcaption className="kb-math__caption">{caption}</figcaption> : null}
    </figure>
  )
}

export type PreformattedProps = { text?: string | null }

/** Preformatted: text shown exactly as typed (spaces and line breaks kept), in a monospace font. */
export function PreformattedBlock({ text }: PreformattedProps) {
  if (!text) return <Empty what="text" />
  return <pre className="kb-pre">{text}</pre>
}

export type PullquoteProps = {
  quote?: string | null
  citation?: string | null
  textColor?: string | null
  borderColor?: string | null
}

/** Pullquote: a large centred quote between two coloured rules, with the citation below. */
export function PullquoteBlock({ quote, citation, textColor, borderColor }: PullquoteProps) {
  if (!quote?.trim()) return <Empty what="quote" />
  const style = {
    ...(safeColor(textColor) ? { '--kb-pq-text': textColor } : {}),
    ...(safeColor(borderColor) ? { '--kb-pq-border': borderColor } : {}),
  } as React.CSSProperties
  return (
    <figure className="kb-pullquote" style={style}>
      <blockquote className="kb-pullquote__quote">
        <p>{quote}</p>
      </blockquote>
      {citation ? <figcaption className="kb-pullquote__cite">{citation}</figcaption> : null}
    </figure>
  )
}

export type PoetryProps = { verse?: string | null; author?: string | null }

/** Poetry (WordPress "Verse"): lines kept as typed, in the text font, with an optional author. */
export function PoetryBlock({ verse, author }: PoetryProps) {
  if (!verse?.trim()) return <Empty what="verse" />
  return (
    <figure className="kb-poetry">
      <div className="kb-poetry__verse">{verse}</div>
      {author ? <figcaption className="kb-poetry__author">— {author}</figcaption> : null}
    </figure>
  )
}
