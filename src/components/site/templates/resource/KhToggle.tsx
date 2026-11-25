'use client'

import React, { useState } from 'react'

/**
 * Phone-size dropdowns of the Knowledge Hub page (kanerika.com: the pillar-page menu and the
 * "Subcategory" list open and close on tap). On wider screens the CSS keeps everything open.
 */
export function KhToggle({
  className,
  label,
  children,
}: {
  className: string
  /** The always-visible row; it toggles the rest. */
  label: React.ReactNode
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`${className}${open ? ' is-open' : ''}`}>
      <button aria-expanded={open} className={`${className}__toggle`} onClick={() => setOpen((o) => !o)} type="button">
        {label}
        <svg aria-hidden="true" className={`${className}__chevron`} height="20" viewBox="0 0 24 24" width="20">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
      <div className={`${className}__body`}>{children}</div>
    </div>
  )
}
