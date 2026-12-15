import Link from 'next/link'
import React from 'react'

/** Internal paths use Next.js links; external sites open in a new tab; tel:/mailto: stay plain. */
export function SmartLink({
  href,
  children,
  className,
  ariaLabel,
  newTab,
}: {
  href?: string | null
  children: React.ReactNode
  className?: string
  ariaLabel?: string
  /** Open in a new tab (external sites always do). */
  newTab?: boolean | null
}) {
  const url = href?.trim() || '#'
  // A file address (/sitemap_index.xml, /x.pdf) is not a page: a Next.js <Link> would prefetch it as
  // one (?_rsc=…), which fails with a 404 in the console. Files get a plain <a>.
  const isFile = /\.[a-z0-9]{2,5}$/i.test(url.split(/[?#]/)[0])
  if (url.startsWith('/') && !url.startsWith('//') && !newTab && !isFile) {
    return (
      <Link aria-label={ariaLabel} className={className} href={url}>
        {children}
      </Link>
    )
  }
  const external = /^https?:\/\//i.test(url) || Boolean(newTab)
  return (
    <a
      aria-label={ariaLabel}
      className={className}
      href={url}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}
