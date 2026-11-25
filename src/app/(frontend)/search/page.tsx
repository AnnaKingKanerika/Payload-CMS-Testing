import type { Metadata } from 'next'
import React from 'react'

import { Card, formatDate } from '@/components/site/blocks'
import { getLinker, latest } from '@/lib/site/data'
import { contentCollections, docPath } from '@/lib/site/routes'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Search', robots: { index: false, follow: true } }

/** Site search (the header's search panel): published content whose title matches the words. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 100)
  const linker = await getLinker()
  const results = q
    ? (
        await Promise.all(
          contentCollections.map(async (collection) =>
            (await latest(collection, 12, { title: { like: q } })).docs.map((doc) => ({ collection, doc })),
          ),
        )
      ).flat()
    : []

  return (
    <>
      <header className="hero">
        <div className="container">
          <p className="eyebrow eyebrow--light">Search</p>
          <h1>{q ? `Results for “${q}”` : 'Search'}</h1>
        </div>
      </header>
      <section className="section">
        <div className="container">
          {results.length ? (
            <div className="card-grid">
              {results.map(({ collection, doc }) => {
                const d = doc as { id: number; title: string; publishedAt?: string | null; excerpt?: string | null; featuredImage?: never }
                return (
                  <Card
                    eyebrow={formatDate(d.publishedAt)}
                    href={docPath(linker, collection, doc as never)}
                    image={d.featuredImage}
                    key={`${collection}-${d.id}`}
                    text={d.excerpt}
                    title={d.title}
                  />
                )
              })}
            </div>
          ) : (
            <p>{q ? 'Nothing matched your search. Try other words.' : 'Type a word in the search box at the top of the page.'}</p>
          )}
        </div>
      </section>
    </>
  )
}
