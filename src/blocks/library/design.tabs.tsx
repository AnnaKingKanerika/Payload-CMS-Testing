'use client'

import React, { useId, useRef, useState } from 'react'

/**
 * The switching part of the Tabs block: a tablist (arrow keys, Home / End move between tabs) and
 * one visible panel. Panels are rendered by the block (Tabs in design.blocks.tsx) and passed in.
 */
export function TabsClient({ labels, panels, variant }: { labels: string[]; panels: React.ReactNode[]; variant: 'underline' | 'pills' }) {
  const [active, setActive] = useState(0)
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const move = (i: number) => {
    const n = (i + labels.length) % labels.length
    setActive(n)
    refs.current[n]?.focus()
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') move(active + 1)
    else if (e.key === 'ArrowLeft') move(active - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(labels.length - 1)
    else return
    e.preventDefault()
  }

  return (
    <div className={`kb-tabs kb-tabs--${variant}`}>
      <div aria-orientation="horizontal" className="kb-tabs__list" onKeyDown={onKey} role="tablist">
        {labels.map((label, i) => (
          <button
            aria-controls={`${id}-panel-${i}`}
            aria-selected={i === active}
            className="kb-tabs__tab"
            id={`${id}-tab-${i}`}
            key={i}
            onClick={() => setActive(i)}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            tabIndex={i === active ? 0 : -1}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div aria-labelledby={`${id}-tab-${i}`} className="kb-tabs__panel" hidden={i !== active} id={`${id}-panel-${i}`} key={i} role="tabpanel" tabIndex={0}>
          {panel}
        </div>
      ))}
    </div>
  )
}
