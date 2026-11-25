'use client'

import React, { useRef } from 'react'

/**
 * Pill tab bar (ARIA tabs): ←/→ (and Home/End) move between tabs, as in the WAI-ARIA tabs pattern.
 * Shared by the Feature Tabs and Tool Tabs sections. Styles come from the section's CSS (`ks-pills`).
 */
export function TabList({
  id,
  tabs,
  active,
  onSelect,
  label,
  className,
}: {
  id: string
  tabs: { label: string; mobileLabel?: string | null }[]
  active: number
  onSelect: (i: number) => void
  label: string
  className?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const move = (i: number) => {
    const n = (i + tabs.length) % tabs.length
    onSelect(n)
    refs.current[n]?.focus()
  }
  return (
    <div aria-label={label} className={`ks-pills${className ? ` ${className}` : ''}`} role="tablist">
      {tabs.map((t, i) => (
        <button
          aria-controls={`${id}-panel-${i}`}
          aria-selected={i === active}
          className="ks-pills__tab"
          id={`${id}-tab-${i}`}
          key={i}
          onClick={() => onSelect(i)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') move(i + 1)
            else if (e.key === 'ArrowLeft') move(i - 1)
            else if (e.key === 'Home') move(0)
            else if (e.key === 'End') move(tabs.length - 1)
            else return
            e.preventDefault()
          }}
          ref={(el) => {
            refs.current[i] = el
          }}
          role="tab"
          tabIndex={i === active ? 0 : -1}
          type="button"
        >
          {t.mobileLabel && t.mobileLabel !== t.label ? (
            <>
              <span className="ks-pills__full">{t.label}</span>
              <span className="ks-pills__short">{t.mobileLabel}</span>
            </>
          ) : (
            t.label
          )}
        </button>
      ))}
    </div>
  )
}
