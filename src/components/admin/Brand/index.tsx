import React from 'react'

import './index.scss'

/** Full Kanerika logo (login and other auth screens). Colour version on light, white version on dark. */
export function Logo() {
  return (
    <span className="kc-brand-logo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="Kanerika" className="kc-brand-logo__light" src="/brand/kanerika-logo.svg" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" aria-hidden="true" className="kc-brand-logo__dark" src="/brand/kanerika-logo-white.svg" />
    </span>
  )
}

/** Kanerika site icon (header breadcrumb). */
export function Icon() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="Kanerika" className="kc-brand-icon" src="/brand/favicon-192.png" />
}
