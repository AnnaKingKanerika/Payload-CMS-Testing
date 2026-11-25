import Link from 'next/link'
import React from 'react'

/** Breadcrumbs of the Elementor archive templates (Yoast): Home › current page. */
export function Crumbs({ label }: { label: string }) {
  return (
    <div className="blx-crumbs">
      <div className="ks-wrap">
        <nav aria-label="Breadcrumb" className="blx-crumbs__nav">
          <Link href="/">Home</Link>
          <svg aria-hidden="true" height="10" viewBox="0 0 8 12" width="7">
            <path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span aria-current="page">{label}</span>
        </nav>
      </div>
    </div>
  )
}
