import Link from 'next/link'
import React from 'react'

/** Internal paths use Next.js links; external sites open in a new tab; tel:/mailto: stay plain. */
export function SmartLink({
  href,
  children,
  className,
  ariaLabel,
}: {
  href?: string | null
  children: React.ReactNode
  className?: string
  ariaLabel?: string
}) {
  const url = href?.trim() || '#'
  if (url.startsWith('/') && !url.startsWith('//')) {
    return (
      <Link aria-label={ariaLabel} className={className} href={url}>
        {children}
      </Link>
    )
  }
  const external = /^https?:\/\//i.test(url)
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
