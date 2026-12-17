import Link from 'next/link'
import React from 'react'

import { NotFoundLogger } from '@/components/site/NotFoundLogger'

/** 404: white page with the site's header and footer. The visit is logged in Tools → 404 Log. */
export default function NotFound() {
  return (
    <section className="not-found">
      <div className="container container--narrow">
        <p className="eyebrow">404</p>
        <h1>This page could not be found.</h1>
        <p className="not-found__lead">It may not be published yet, or it has moved.</p>
        <Link href="/" className="btn btn--accent">
          Back to Home
        </Link>
      </div>
      <NotFoundLogger />
    </section>
  )
}
