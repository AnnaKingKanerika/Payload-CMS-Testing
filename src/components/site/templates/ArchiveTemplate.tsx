import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import type { Archive } from '@/lib/site/data'
import type { Where } from 'payload'

import { getLinker, getListingTemplate, latest, withDescendants } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'

import { Breadcrumbs, Card, formatDate } from '../blocks'
import { ListingPage } from './ListingPage'

export const ARCHIVE_PAGE_SIZE = 12

/** Category and tag archives, e.g. /resources/blogs/ and /resources/blogs/page/2/. */
export async function ArchiveTemplate({ archive, query = {} }: { archive: Archive; query?: Record<string, string | string[] | undefined> }) {
  // A category with a listing page template (Reuse Templates) uses that layout.
  if (archive.taxonomy === 'categories') {
    const template = await getListingTemplate(archive.term.id)
    if (template) return <ListingPage archive={archive} query={query} template={template} />
  }
  const linker = await getLinker()
  const where: Where =
    archive.taxonomy === 'categories'
      ? { categories: { in: withDescendants(linker, archive.term.id) } }
      : { tags: { in: [archive.term.id] } }
  const result = await latest('posts', ARCHIVE_PAGE_SIZE, where, archive.page)
  if (archive.page > 1 && !result.docs.length) notFound()

  const pageHref = (n: number) => (n <= 1 ? archive.basePath : `${archive.basePath}page/${n}/`)

  return (
    <>
      <header className="hero">
        <div className="container">
          <Breadcrumbs items={[{ label: archive.term.name }]} />
          <p className="eyebrow eyebrow--light">{archive.taxonomy === 'categories' ? 'Resources' : 'Tag'}</p>
          <h1>{archive.term.name}</h1>
          {archive.term.description ? <p className="hero__lead">{archive.term.description}</p> : null}
        </div>
      </header>

      <section className="section">
        <div className="container">
          {result.docs.length ? (
            <div className="card-grid">
              {result.docs.map((p) => (
                <Card
                  key={p.id}
                  href={docPath(linker, 'posts', p)}
                  title={p.title}
                  image={p.featuredImage}
                  eyebrow={formatDate(p.publishedAt)}
                  text={p.excerpt}
                />
              ))}
            </div>
          ) : (
            <p>Nothing has been published here yet.</p>
          )}

          {result.totalPages > 1 ? (
            <nav className="pagination" aria-label="Pages">
              {result.hasPrevPage ? <Link href={pageHref(archive.page - 1)}>← Previous</Link> : <span />}
              <span>
                Page {archive.page} of {result.totalPages}
              </span>
              {result.hasNextPage ? <Link href={pageHref(archive.page + 1)}>Next →</Link> : <span />}
            </nav>
          ) : null}
        </div>
      </section>
    </>
  )
}
