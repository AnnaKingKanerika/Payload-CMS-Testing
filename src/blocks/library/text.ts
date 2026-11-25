import type React from 'react'

import { colorField } from '../fields'
import type { RegistryEntry } from '../registry'
import {
  CODE_LANGUAGES,
  CodeBlock,
  type CodeProps,
  DetailsBlock,
  type DetailsProps,
  MathBlock,
  type MathProps,
  PoetryBlock,
  type PoetryProps,
  PreformattedBlock,
  type PreformattedProps,
  PullquoteBlock,
  type PullquoteProps,
} from './textBlocks/TextBlocks'

/**
 * "Text" blocks of the block library (WordPress-style inserter), plus Separator (Design).
 * - Built-in editor nodes (`node`): Heading, List, Numbered list, Checklist, Quote, Table,
 *   Separator. Saved as standard Lexical nodes; src/lexical/blockInserter/insert.ts runs Payload's
 *   own command for each (SLASH_ITEM) and the website draws them with the default converters.
 * - Custom blocks (`block`): Code, Details, Math, Preformatted, Pullquote, Poetry. Components in
 *   textBlocks/TextBlocks.tsx; icons in text.icons.tsx, styles in text.css.
 * WordPress's "Classic" block is not needed: this editor is the classic editor.
 */
export const TEXT_BLOCKS: RegistryEntry[] = [
  { kind: 'node', slug: 'heading', label: 'Heading', icon: 'heading', category: 'text', keywords: ['title', 'h2', 'h3', 'subheading', 'h1', 'h4'] },
  { kind: 'node', slug: 'list', label: 'List', icon: 'list', category: 'text', keywords: ['bullet', 'bulleted', 'unordered', 'ul', 'points'] },
  { kind: 'node', slug: 'numbered-list', label: 'Numbered list', icon: 'numberedList', category: 'text', keywords: ['ordered', 'ol', 'steps', 'numbers', 'list'] },
  { kind: 'node', slug: 'checklist', label: 'Checklist', icon: 'checklist', category: 'text', keywords: ['todo', 'tick', 'check', 'list', 'tasks'] },
  { kind: 'node', slug: 'quote', label: 'Quote', icon: 'quote', category: 'text', keywords: ['blockquote', 'citation', 'testimonial'] },
  {
    kind: 'block',
    slug: 'code',
    label: 'Code',
    icon: 'code',
    category: 'text',
    keywords: ['snippet', 'programming', 'sql', 'python', 'script', 'syntax', 'monospace'],
    Component: CodeBlock as React.ComponentType<CodeProps>,
    fields: [
      { name: 'language', label: 'Language', type: 'select', defaultValue: 'text', options: [...CODE_LANGUAGES] },
      { name: 'code', label: 'Code', type: 'code', required: true, admin: { description: 'Pasted exactly as written: spaces and line breaks are kept.' } },
      { name: 'caption', label: 'Caption (optional)', type: 'text' },
    ],
  },
  {
    kind: 'block',
    slug: 'details',
    label: 'Details',
    icon: 'details',
    category: 'text',
    keywords: ['toggle', 'collapse', 'expand', 'summary', 'hide', 'spoiler', 'accordion', 'show more'],
    Component: DetailsBlock as React.ComponentType<DetailsProps>,
    fields: [
      { name: 'summary', label: 'Title (always shown)', type: 'text', required: true },
      { name: 'content', label: 'Text (shown when opened)', type: 'richText' },
      { name: 'open', label: 'Open by default', type: 'checkbox', defaultValue: false },
    ],
  },
  {
    kind: 'block',
    slug: 'math',
    label: 'Math',
    icon: 'math',
    category: 'text',
    keywords: ['formula', 'equation', 'latex', 'tex', 'mathml', 'maths'],
    Component: MathBlock as React.ComponentType<MathProps>,
    fields: [
      {
        name: 'latex',
        label: 'Formula (LaTeX)',
        type: 'textarea',
        required: true,
        admin: { rows: 3, description: 'For example: ROI = \\frac{Gain - Cost}{Cost} \\times 100\\%  or  \\sqrt{a^2 + b^2}' },
      },
      { name: 'caption', label: 'Caption (optional)', type: 'text' },
    ],
  },
  {
    kind: 'block',
    slug: 'preformatted',
    label: 'Preformatted',
    icon: 'preformatted',
    category: 'text',
    keywords: ['pre', 'monospace', 'plain', 'spacing', 'ascii', 'fixed'],
    Component: PreformattedBlock as React.ComponentType<PreformattedProps>,
    fields: [{ name: 'text', label: 'Text (shown exactly as typed)', type: 'textarea', required: true, admin: { rows: 6 } }],
  },
  {
    kind: 'block',
    slug: 'pullquote',
    label: 'Pullquote',
    icon: 'pullquote',
    category: 'text',
    keywords: ['quote', 'highlight', 'emphasis', 'testimonial', 'callout', 'citation'],
    Component: PullquoteBlock as React.ComponentType<PullquoteProps>,
    fields: [
      { name: 'quote', label: 'Quote', type: 'textarea', required: true, admin: { rows: 3 } },
      { name: 'citation', label: 'Citation (optional)', type: 'text', admin: { placeholder: 'Name, Title at Company' } },
      {
        type: 'collapsible',
        label: 'Colours',
        admin: { initCollapsed: true },
        fields: [
          {
            type: 'row',
            fields: [colorField('textColor', 'Quote text', { width: '50%' }), colorField('borderColor', 'Top and bottom rules', { width: '50%' })],
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'poetry',
    label: 'Poetry',
    icon: 'poetry',
    category: 'text',
    keywords: ['verse', 'poem', 'lines', 'lyrics'],
    Component: PoetryBlock as React.ComponentType<PoetryProps>,
    fields: [
      { name: 'verse', label: 'Verse (line breaks are kept)', type: 'textarea', required: true, admin: { rows: 6 } },
      { name: 'author', label: 'Author (optional)', type: 'text' },
    ],
  },
  { kind: 'node', slug: 'table', label: 'Table', icon: 'table', category: 'text', keywords: ['grid', 'rows', 'columns', 'data', 'comparison'] },
  { kind: 'node', slug: 'separator', label: 'Separator', icon: 'separator', category: 'design', keywords: ['divider', 'line', 'hr', 'horizontal rule', 'break'] },
]
