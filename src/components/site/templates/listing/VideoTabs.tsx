'use client'

import React, { useId, useRef, useState } from 'react'

/**
 * Tabs of the Videos page: a sticky row of tab buttons (wraps on wide screens, scrolls sideways on
 * phones) and one panel per tab. Arrow keys, Home and End move between tabs, as Elementor's tabs do.
 */
export function VideoTabs({ labels, panels }: { labels: string[]; panels: React.ReactNode[] }) {
  const [active, setActive] = useState(0)
  const base = useId()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const go = (i: number) => {
    const next = (i + labels.length) % labels.length
    setActive(next)
    buttons.current[next]?.focus()
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(active + 1)
    else if (e.key === 'ArrowLeft') go(active - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(labels.length - 1)
    else return
    e.preventDefault()
  }

  return (
    <div className="bl-vtabs__box">
      <div aria-label="Video playlists" className="bl-vtabs__heading" onKeyDown={onKey} role="tablist">
        {labels.map((label, i) => (
          <button
            aria-controls={`${base}-p${i}`}
            aria-selected={i === active}
            className="bl-vtabs__tab"
            id={`${base}-t${i}`}
            key={label}
            onClick={() => setActive(i)}
            ref={(el) => {
              buttons.current[i] = el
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
        <div aria-labelledby={`${base}-t${i}`} className="bl-vtabs__panel" hidden={i !== active} id={`${base}-p${i}`} key={labels[i]} role="tabpanel">
          {panel}
        </div>
      ))}
    </div>
  )
}
