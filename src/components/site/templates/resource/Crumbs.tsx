import Link from 'next/link'
import React from 'react'

const Chevron = () => (
  <svg aria-hidden="true" className="rs-crumbs__sep" height="13" viewBox="0 0 8 13" width="8">
    <path d="m1.5 1.5 5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
  </svg>
)

/** Yoast breadcrumbs as kanerika.com shows them: grey links, the current page last. */
export function Crumbs({ items, className }: { items: { label: string; href?: string }[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={['rs-crumbs', className].filter(Boolean).join(' ')}>
      <p>
        <Link href="/">Home</Link>
        {items.map((it, i) => (
          <React.Fragment key={i}>
            <Chevron />
            {it.href ? <Link href={it.href}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </React.Fragment>
        ))}
      </p>
    </nav>
  )
}
