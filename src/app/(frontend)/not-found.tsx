import Link from 'next/link'
import React from 'react'

export default function NotFound() {
  return (
    <section className="hero">
      <div className="container container--narrow not-found">
        <p className="eyebrow eyebrow--light">404</p>
        <h1>This page could not be found.</h1>
        <p className="hero__lead">It may not be published yet, or it has moved.</p>
        <Link href="/" className="btn btn--accent">
          Back to Home
        </Link>
      </div>
    </section>
  )
}
