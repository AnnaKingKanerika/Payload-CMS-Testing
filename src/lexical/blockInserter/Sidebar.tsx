'use client'

import { DndContext, DragOverlay, PointerSensor, useDraggable, useSensor, useSensors, type DragMoveEvent } from '@dnd-kit/core'
import type { PluginComponent } from '@payloadcms/richtext-lexical'
import { useEditorConfigContext } from '@payloadcms/richtext-lexical/client'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { useEditDepth, usePreferences } from '@payloadcms/ui'
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { BlockIcon } from '@/blocks/icons'
import { BLOCK_CATEGORIES, type InserterItem } from '@/blocks/registry'

import { dropLineAt, insertEntry, registerInsertHistory, registerSelectionTracker, registerTrailingParagraph, type DropLine } from './insert'
import { INSERTER_PREFERENCE, inserterStore, useInserter } from './store'
import './sidebar.scss'

export type InserterClientProps = { items: InserterItem[] }

const matches = (item: InserterItem, q: string) => {
  if (!q) return true
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const hay = [item.label, item.slug, ...item.keywords].join(' ').toLowerCase()
  return words.every((w) => hay.includes(w))
}

/** One block box: drag it into the content, or click / Enter to insert after the selected block. */
function BlockBox({ item, onInsert }: { item: InserterItem; onInsert: (item: InserterItem) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.key ?? item.slug, data: { item } })
  return (
    <div
      {...attributes}
      {...listeners}
      aria-roledescription="draggable block"
      aria-selected={false}
      className={`kc-ins__box${isDragging ? ' kc-ins__box--dragging' : ''}`}
      data-key={item.key ?? item.slug}
      data-slug={item.slug}
      onClick={() => onInsert(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onInsert(item)
        }
      }}
      ref={setNodeRef}
      role="option"
      tabIndex={0}
    >
      <BlockIcon name={item.icon} />
      <span className="kc-ins__label">{item.label}</span>
    </div>
  )
}

/** Arrow keys between boxes: left / right in order, up / down to the box above / below. */
function moveFocus(list: HTMLElement, from: HTMLElement, key: string) {
  const boxes = [...list.querySelectorAll<HTMLElement>('[role="option"]')]
  const i = boxes.indexOf(from)
  if (i < 0) return
  let next: HTMLElement | undefined
  if (key === 'ArrowRight') next = boxes[i + 1]
  else if (key === 'ArrowLeft') next = boxes[i - 1]
  else {
    const a = from.getBoundingClientRect()
    const down = key === 'ArrowDown'
    const candidates = boxes
      .map((b) => ({ b, r: b.getBoundingClientRect() }))
      .filter(({ r }) => (down ? r.top > a.top + 4 : r.top < a.top - 4))
      .sort((p, q) => (down ? p.r.top - q.r.top : q.r.top - p.r.top) || Math.abs(p.r.left - a.left) - Math.abs(q.r.left - a.left))
    const rowTop = candidates[0]?.r.top
    next = candidates.filter(({ r }) => r.top === rowTop).sort((p, q) => Math.abs(p.r.left - a.left) - Math.abs(q.r.left - a.left))[0]?.b
  }
  next?.focus()
}

/**
 * The block library sidebar ("+" in the editor toolbar). Lives inside the editor (a Lexical plugin,
 * so it inserts into this editor) and is shown at the left of the edit screen, pushing the content.
 */
export const BlockInserterSidebar: PluginComponent<InserterClientProps> = ({ clientProps }) => {
  const [editor] = useLexicalComposerContext()
  const { editorConfig } = useEditorConfigContext()
  const depth = useEditDepth()
  const { getPreference, setPreference } = usePreferences()
  const { open } = useInserter()
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [narrow, setNarrow] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<InserterItem | null>(null)
  const [line, setLine] = useState<DropLine | null>(null)
  const loaded = useRef(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const headingId = useId()
  const [saved, setSaved] = useState<InserterItem[]>([])
  const items = useMemo(() => [...(clientProps?.items ?? []), ...saved], [clientProps?.items, saved])
  const mainEditor = depth <= 1

  // This editor is the one the sidebar inserts into; the toolbar "+" shows while it exists.
  useEffect(() => {
    if (!mainEditor) return
    inserterStore.set({ editor })
    return () => inserterStore.set({ editor: null })
  }, [editor, mainEditor])

  // Saved reusable blocks (Reuse Templates of type "Reusable block"), each listed by name. Reloaded
  // each time the sidebar opens, so a block saved in another tab shows up.
  useEffect(() => {
    if (!open || !mainEditor) return
    let alive = true
    fetch('/api/reuse-templates?where[templateType][equals]=block&where[_status][equals]=published&limit=100&depth=0&sort=title', {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((body: { docs?: { id: number; title?: string }[] }) => {
        if (!alive) return
        setSaved(
          (body.docs ?? []).map((d) => ({
            key: `reusable-${d.id}`,
            slug: 'reusable',
            kind: 'block',
            label: d.title || `Reusable block ${d.id}`,
            icon: 'reusable',
            category: 'reusable',
            keywords: ['reusable', 'template', 'synced', 'saved'],
            fields: { template: d.id },
          })),
        )
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [open, mainEditor])

  // Insert + Payload's default values = one Undo step.
  useEffect(() => registerInsertHistory(editor), [editor])
  // Remembers the block the cursor was last in: a click / Enter on a box inserts after it.
  useEffect(() => registerSelectionTracker(editor), [editor])
  // Always a line to type on after a block that ends the content.
  useEffect(() => registerTrailingParagraph(editor), [editor])

  // Open / closed: saved per user (Payload preferences).
  useEffect(() => {
    if (!mainEditor) return
    void getPreference<{ open?: boolean }>(INSERTER_PREFERENCE).then((p) => {
      loaded.current = true
      inserterStore.set({ open: Boolean(p?.open) })
    })
  }, [getPreference, mainEditor])
  useEffect(() => {
    if (loaded.current && mainEditor) void setPreference(INSERTER_PREFERENCE, { open })
  }, [open, mainEditor, setPreference])

  // Under 1024px it is a drawer over the page (attached to <body>, above everything).
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const update = () => setNarrow(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Shown at the left of the edit screen (before the fields).
  useEffect(() => {
    if (!mainEditor) return
    setHost((editor.getRootElement()?.closest('.document-fields') as HTMLElement | null) ?? null)
  }, [editor, mainEditor])
  useEffect(() => {
    document.documentElement.classList.toggle('kc-ins-open', open && mainEditor)
    if (open) requestAnimationFrame(() => searchRef.current?.focus())
    return () => document.documentElement.classList.remove('kc-ins-open')
  }, [open, mainEditor])

  const close = useCallback(() => inserterStore.set({ open: false }), [])

  // Esc closes it (not while a drawer or popup of the editor is open).
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (document.querySelector('.drawer--is-open, .payload__modal-item--enterDone')) return
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  const insert = useCallback(
    (item: InserterItem, target: Parameters<typeof insertEntry>[3] = null) => {
      insertEntry(editor, editorConfig, item, target)
      if (narrow) close()
    },
    [editor, editorConfig, close, narrow],
  )

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const pointer = (e: DragMoveEvent) => {
    const start = e.activatorEvent as PointerEvent
    return { x: start.clientX + e.delta.x, y: start.clientY + e.delta.y }
  }

  const groups = useMemo(
    () =>
      BLOCK_CATEGORIES.map((c) => ({ ...c, items: items.filter((i) => i.category === c.key && matches(i, query.trim())) })).filter(
        (g) => g.items.length,
      ),
    [items, query],
  )

  if (!mainEditor || !host) return null

  const sidebar = (
    <aside aria-hidden={!open} aria-labelledby={headingId} className={`kc-ins${open ? ' kc-ins--open' : ''}`} inert={!open}>
      <div className="kc-ins__head">
        <h2 className="kc-ins__title" id={headingId}>
          Blocks
        </h2>
        <button aria-label="Close blocks" className="kc-ins__close" onClick={close} type="button">
          <svg aria-hidden="true" height="20" viewBox="0 0 24 24" width="20">
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
        </button>
      </div>
      <div className="kc-ins__search">
        <input
          aria-label="Search blocks"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              listRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus()
            }
          }}
          placeholder="Search"
          ref={searchRef}
          type="search"
          value={query}
        />
      </div>
      <DndContext
        onDragCancel={() => {
          setActive(null)
          setLine(null)
        }}
        onDragEnd={(e) => {
          const p = pointer(e)
          const drop = dropLineAt(editor, p.x, p.y)
          const item = e.active.data.current?.item as InserterItem | undefined
          setActive(null)
          setLine(null)
          if (drop && item) insert(item, drop.target) // outside the content: nothing happens
        }}
        onDragMove={(e) => {
          const p = pointer(e)
          setLine(dropLineAt(editor, p.x, p.y))
        }}
        onDragStart={(e) => setActive((e.active.data.current?.item as InserterItem) ?? null)}
        sensors={sensors}
      >
        <div
          aria-label="Blocks"
          className="kc-ins__list"
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && e.target instanceof HTMLElement && e.target.matches('[role="option"]')) {
              e.preventDefault()
              moveFocus(e.currentTarget, e.target, e.key)
            }
          }}
          ref={listRef}
          role="listbox"
        >
          {groups.length ? (
            groups.map((g) => (
              <div aria-label={g.label} className="kc-ins__group" key={g.key} role="group">
                <h3 className="kc-ins__cat">
                  {g.label}
                  {g.key === 'reusable' ? (
                    <a className="kc-ins__cat-link" href="/admin/collections/reuse-templates/create" rel="noopener" target="_blank">
                      + New
                    </a>
                  ) : null}
                </h3>
                <div className="kc-ins__grid">
                  {g.items.map((item) => (
                    <BlockBox item={item} key={item.key ?? item.slug} onInsert={(i) => insert(i)} />
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="kc-ins__empty" role="status">
              No blocks found.
            </p>
          )}
        </div>
        {createPortal(
          <>
            <DragOverlay dropAnimation={null}>
              {active ? (
                <div className="kc-ins__box kc-ins__box--ghost">
                  <BlockIcon name={active.icon} />
                  <span className="kc-ins__label">{active.label}</span>
                </div>
              ) : null}
            </DragOverlay>
            {line ? <div aria-hidden="true" className="kc-ins__line" style={{ top: line.top - 1, left: line.left, width: line.width }} /> : null}
          </>,
          document.body,
        )}
      </DndContext>
    </aside>
  )

  return (
    <>
      {createPortal(sidebar, narrow ? document.body : host)}
      {open ? createPortal(<div aria-hidden="true" className="kc-ins__backdrop" onClick={close} />, document.body) : null}
    </>
  )
}
