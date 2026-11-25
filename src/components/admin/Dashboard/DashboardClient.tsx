'use client'

import { ChevronIcon, usePreferences } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'

import {
  DASHBOARD_PREF_KEY,
  defaultLayout,
  MAX_COLUMNS,
  normalizeLayout,
  setColumnCount,
  type DashboardLayout,
  type WidgetMeta,
} from './layout'

type Props = {
  available: WidgetMeta[]
  /** Server-rendered box contents, keyed by box id. Hidden boxes are absent. */
  content: Record<string, React.ReactNode>
  initialLayout: DashboardLayout
  userName: string
}

type DropTarget = { col: number; index: number }

export function DashboardClient({ available, content, initialLayout, userName }: Props) {
  const router = useRouter()
  const { setPreference } = usePreferences()
  const [layout, setLayout] = useState<DashboardLayout>(initialLayout)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [drop, setDrop] = useState<DropTarget | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const optionsId = useId()

  const meta = new Map<string, WidgetMeta>(available.map((w) => [w.id, w]))
  const allowedIds = available.map((w) => w.id)

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
  }, [])

  const persist = useCallback(
    (next: DashboardLayout) => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        void setPreference(DASHBOARD_PREF_KEY, next)
      }, 400)
    },
    [setPreference],
  )

  const commit = (next: DashboardLayout) => {
    setLayout(next)
    persist(next)
  }

  // ---------- screen options ----------

  const toggleHidden = async (id: string) => {
    const isHidden = layout.hidden.includes(id)
    const next = {
      ...layout,
      hidden: isHidden ? layout.hidden.filter((h) => h !== id) : [...layout.hidden, id],
    }
    setLayout(next)
    if (isHidden && !(id in content)) {
      // The box was not rendered on the server: save now, then fetch its content.
      if (saveTimer.current) clearTimeout(saveTimer.current)
      await setPreference(DASHBOARD_PREF_KEY, next)
      router.refresh()
    } else {
      persist(next)
    }
  }

  const resetLayout = async () => {
    const next = normalizeLayout(defaultLayout(), allowedIds)
    setLayout(next)
    if (saveTimer.current) clearTimeout(saveTimer.current)
    await setPreference(DASHBOARD_PREF_KEY, next)
    if (next.columns.flat().some((id) => !(id in content))) router.refresh()
  }

  // ---------- moving boxes ----------

  const visibleIn = (col: string[]) => col.filter((id) => !layout.hidden.includes(id))

  /** Moves a box to a position among the visible boxes of a column. */
  const moveTo = (id: string, col: number, visibleIndex: number) => {
    const columns = layout.columns.map((c) => c.filter((x) => x !== id))
    const target = columns[col]
    const anchor = visibleIn(target)[visibleIndex]
    const at = anchor === undefined ? target.length : target.indexOf(anchor)
    target.splice(at, 0, id)
    commit({ ...layout, columns })
  }

  const moveBy = (id: string, dir: -1 | 1) => {
    const col = layout.columns.findIndex((c) => c.includes(id))
    const visible = visibleIn(layout.columns[col])
    const pos = visible.indexOf(id)
    const others = visible.filter((x) => x !== id)
    if (dir === -1) {
      if (pos > 0) moveTo(id, col, pos - 1)
      else if (col > 0) moveTo(id, col - 1, visibleIn(layout.columns[col - 1]).length)
    } else if (pos < visible.length - 1) {
      moveTo(id, col, pos + 1 <= others.length ? pos + 1 : others.length)
    } else if (col < layout.columns.length - 1) {
      moveTo(id, col + 1, 0)
    }
  }

  const toggleCollapsed = (id: string) => {
    const collapsed = layout.collapsed.includes(id)
      ? layout.collapsed.filter((c) => c !== id)
      : [...layout.collapsed, id]
    commit({ ...layout, collapsed })
  }

  // ---------- drag and drop (native HTML5) ----------

  const onDragStart = (e: React.DragEvent<HTMLElement>, id: string) => {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
    const box = e.currentTarget.closest('.kc-box')
    if (box instanceof HTMLElement) e.dataTransfer.setDragImage(box, 24, 18)
    // Defer so the drag image is taken before the box fades.
    setTimeout(() => setDragId(id), 0)
  }

  const onDragOver = (e: React.DragEvent<HTMLDivElement>, col: number) => {
    if (!dragId) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    const boxes = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-box-id]')).filter(
      (el) => el.dataset.boxId !== dragId,
    )
    let index = boxes.length
    for (let i = 0; i < boxes.length; i++) {
      const rect = boxes[i].getBoundingClientRect()
      if (e.clientY < rect.top + rect.height / 2) {
        index = i
        break
      }
    }
    if (!drop || drop.col !== col || drop.index !== index) setDrop({ col, index })
  }

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (dragId && drop) moveTo(dragId, drop.col, drop.index)
    setDragId(null)
    setDrop(null)
  }

  const onDragEnd = () => {
    setDragId(null)
    setDrop(null)
  }

  // ---------- render ----------

  const firstName = userName.split(/[\s@]/)[0] || userName
  const columnCount = layout.columns.length

  return (
    <div className="kc-dash">
      <div className="kc-dash__head">
        <div>
          <h1 className="kc-dash__title">Dashboard</h1>
          <p className="kc-dash__welcome">Welcome back, {firstName}.</p>
        </div>
        <button
          aria-controls={optionsId}
          aria-expanded={optionsOpen}
          className={`kc-screen-options__toggle${optionsOpen ? ' is-open' : ''}`}
          onClick={() => setOptionsOpen((o) => !o)}
          type="button"
        >
          Screen Options
          <ChevronIcon direction={optionsOpen ? 'up' : 'down'} size="small" />
        </button>
      </div>

      {optionsOpen && (
        <div className="kc-screen-options" id={optionsId}>
          <fieldset className="kc-screen-options__set">
            <legend>Boxes</legend>
            <div className="kc-screen-options__boxes">
              {available.map((w) => (
                <label className="kc-check" key={w.id} title={w.description}>
                  <input
                    checked={!layout.hidden.includes(w.id)}
                    onChange={() => void toggleHidden(w.id)}
                    type="checkbox"
                  />
                  <span>{w.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="kc-screen-options__set">
            <legend>Layout</legend>
            <div className="kc-screen-options__cols">
              <span>Number of columns:</span>
              {Array.from({ length: MAX_COLUMNS }, (_, i) => i + 1).map((n) => (
                <label className="kc-check" key={n}>
                  <input
                    checked={columnCount === n}
                    name={`${optionsId}-cols`}
                    onChange={() => commit(setColumnCount(layout, n))}
                    type="radio"
                  />
                  <span>{n}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="kc-screen-options__footer">
            <span className="kc-note">Drag boxes by their title bar. Your layout is saved to your account.</span>
            <button className="kc-link-btn" onClick={() => void resetLayout()} type="button">
              Reset to default layout
            </button>
          </div>
        </div>
      )}

      <div
        className={`kc-grid kc-grid--cols-${columnCount}${dragId ? ' kc-grid--dragging' : ''}`}
        style={{ '--kc-cols': columnCount } as React.CSSProperties}
      >
        {layout.columns.map((col, c) => {
          const visible = visibleIn(col)
          const nodes: React.ReactNode[] = []
          let k = 0
          const placeholder = (
            <div aria-hidden="true" className="kc-drop-placeholder" key="__placeholder" />
          )
          for (const id of visible) {
            if (id !== dragId) {
              if (drop?.col === c && drop.index === k) nodes.push(placeholder)
              k++
            }
            const w = meta.get(id)
            if (!w) continue
            const collapsed = layout.collapsed.includes(id)
            const titleId = `kc-box-title-${id}`
            nodes.push(
              <section
                aria-labelledby={titleId}
                className={`kc-box${collapsed ? ' kc-box--collapsed' : ''}${dragId === id ? ' kc-box--dragging' : ''}`}
                data-box-id={id}
                key={id}
              >
                <header
                  className="kc-box__header"
                  draggable
                  onDragEnd={onDragEnd}
                  onDragStart={(e) => onDragStart(e, id)}
                  title="Drag to move"
                >
                  <span aria-hidden="true" className="kc-box__grip">
                    ⋮⋮
                  </span>
                  <h2 className="kc-box__title" id={titleId}>
                    {w.title}
                  </h2>
                  <div className="kc-box__controls">
                    <button
                      aria-label={`Move ${w.title} box up`}
                      className="kc-icon-btn"
                      onClick={() => moveBy(id, -1)}
                      type="button"
                    >
                      <ChevronIcon direction="up" size="small" />
                    </button>
                    <button
                      aria-label={`Move ${w.title} box down`}
                      className="kc-icon-btn"
                      onClick={() => moveBy(id, 1)}
                      type="button"
                    >
                      <ChevronIcon direction="down" size="small" />
                    </button>
                    <button
                      aria-expanded={!collapsed}
                      aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${w.title} box`}
                      className="kc-icon-btn kc-icon-btn--toggle"
                      onClick={() => toggleCollapsed(id)}
                      type="button"
                    >
                      <span aria-hidden="true">{collapsed ? '▸' : '▾'}</span>
                    </button>
                  </div>
                </header>
                {!collapsed && (
                  <div className="kc-box__body">
                    {id in content ? content[id] : <p className="kc-empty">Loading…</p>}
                  </div>
                )}
              </section>,
            )
          }
          if (drop?.col === c && drop.index === k) nodes.push(placeholder)

          return (
            <div
              className={`kc-col${visible.length === 0 ? ' kc-col--empty' : ''}`}
              key={c}
              onDragOver={(e) => onDragOver(e, c)}
              onDrop={onDrop}
            >
              {nodes}
              {visible.length === 0 && !dragId && <div className="kc-col__hint">Drag boxes here</div>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
