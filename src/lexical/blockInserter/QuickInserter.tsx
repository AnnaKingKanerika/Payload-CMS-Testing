'use client'

import type { PluginComponent } from '@payloadcms/richtext-lexical'
import { useEditorConfigContext } from '@payloadcms/richtext-lexical/client'
import { $getNearestNodeFromDOMNode } from '@payloadcms/richtext-lexical/lexical'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { BlockIcon } from '@/blocks/icons'
import type { InserterItem } from '@/blocks/registry'

import { insertEntry } from './insert'
import { DEFAULT_RECENT, RECENT_MAX, useRecentBlocks } from './recent'
import { inserterStore } from './store'
import type { InserterClientProps } from './Sidebar'

const matches = (item: InserterItem, q: string) => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = [item.label, item.slug, ...item.keywords].join(' ').toLowerCase()
  return words.every((w) => hay.includes(w))
}

type Open = { top: number; left: number; target: { key: string | null; place: 'after' } }

/**
 * The "+" beside a line (Payload's add-block handle) opens this small panel instead of the long
 * "/" menu, as WordPress's quick inserter: a search box, the 6 blocks this person used most recently,
 * and "Browse all" (the full block sidebar). The chosen block goes after that line (or replaces it
 * when the line is empty). Typing "/" in the text still opens Payload's menu.
 */
export const QuickInserter: PluginComponent<InserterClientProps> = ({ clientProps }) => {
  const [editor] = useLexicalComposerContext()
  const { editorConfig } = useEditorConfigContext()
  const { keys, remember } = useRecentBlocks()
  const [open, setOpen] = useState<Open | null>(null)
  const [query, setQuery] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const items = useMemo(() => clientProps?.items ?? [], [clientProps?.items])

  // Payload's "+" handle of THIS editor (nested editors have their own): open the panel instead.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest?.('.add-block-menu') as HTMLElement | null
      const root = editor.getRootElement()
      if (!button || !root) return
      const mine = button.closest('.rich-text-lexical') === root.closest('.rich-text-lexical')
      if (!mine) return
      e.preventDefault()
      e.stopPropagation()
      // The line the "+" stands beside: the top-level block nearest to it vertically.
      const b = button.getBoundingClientRect()
      const mid = b.top + b.height / 2
      const blocks = [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.getBoundingClientRect().height > 0)
      let line: HTMLElement | null = null
      let best = Infinity
      for (const el of blocks) {
        const r = el.getBoundingClientRect()
        const d = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0
        if (d < best) (best = d), (line = el)
      }
      const key = line ? editor.read(() => $getNearestNodeFromDOMNode(line!)?.getKey() ?? null) : null
      const width = 352
      const left = Math.min(Math.max(8, b.left), window.innerWidth - width - 8)
      const top = b.bottom + 6
      setQuery('')
      setOpen({ top, left, target: { key, place: 'after' } })
    }
    // Capture phase: before Payload's own handler (which would open the "/" menu).
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [editor])

  const close = useCallback(() => setOpen(null), [])

  // Focus the search; close on Esc, outside click, scroll of the page.
  useEffect(() => {
    if (!open) return
    requestAnimationFrame(() => searchRef.current?.focus())
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
        editor.focus()
      }
    }
    const onDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && !(e.target as Element)?.closest?.('.add-block-menu')) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open, close, editor])

  // Keep it inside the window (open upwards when there is no room below).
  useEffect(() => {
    if (!open || !panelRef.current) return
    const r = panelRef.current.getBoundingClientRect()
    if (r.bottom > window.innerHeight - 8) {
      const top = Math.max(8, open.top - r.height - 40)
      if (top !== open.top) setOpen({ ...open, top })
    }
  }, [open])

  const recent = useMemo(() => {
    const byKey = new Map(items.map((i) => [i.key ?? i.slug, i]))
    const list = (keys.length ? keys : DEFAULT_RECENT).map((k) => byKey.get(k)).filter(Boolean) as InserterItem[]
    // Fill up to 6 with the defaults (someone who used only two blocks still sees six).
    for (const k of DEFAULT_RECENT) if (list.length < RECENT_MAX && byKey.get(k) && !list.includes(byKey.get(k)!)) list.push(byKey.get(k)!)
    return list.slice(0, RECENT_MAX)
  }, [items, keys])

  const q = query.trim()
  const shown = q ? items.filter((i) => matches(i, q)) : recent

  const choose = (item: InserterItem) => {
    if (!open) return
    const target = open.target
    close()
    insertEntry(editor, editorConfig, item, target)
    remember(item.key ?? item.slug)
  }

  if (!open) return null
  return createPortal(
    <div aria-label="Add a block" className="kc-qi" ref={panelRef} role="dialog" style={{ top: open.top, left: open.left }}>
      <div className="kc-qi__search">
        <input
          aria-label="Search blocks"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && shown[0]) {
              e.preventDefault()
              choose(shown[0])
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              panelRef.current?.querySelector<HTMLElement>('.kc-qi__box')?.focus()
            }
          }}
          placeholder="Search"
          ref={searchRef}
          type="search"
          value={query}
        />
      </div>
      {!q ? <p className="kc-qi__heading">Recently used</p> : null}
      {shown.length ? (
        <div className="kc-qi__grid" role="listbox">
          {shown.map((item) => (
            <button aria-label={`Insert ${item.label}`} className="kc-qi__box" key={item.key ?? item.slug} onClick={() => choose(item)} role="option" aria-selected={false} type="button">
              <BlockIcon name={item.icon} />
              <span className="kc-qi__label">{item.label}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="kc-qi__empty" role="status">
          No blocks found.
        </p>
      )}
      <button
        className="kc-qi__all"
        onClick={() => {
          close()
          inserterStore.set({ open: true })
        }}
        type="button"
      >
        Browse all
      </button>
    </div>,
    document.body,
  )
}
