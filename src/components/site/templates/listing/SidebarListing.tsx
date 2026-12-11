import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import type { Category, Media as MediaType, Tag } from '@/payload-types'
import type { Where } from 'payload'

import { getLinker, latest, withDescendants, type Archive, type ListingTemplate } from '@/lib/site/data'
import { docPath, termPath } from '@/lib/site/routes'
import '@/sections/sections.css'

import { Media } from '../../Media'
import { plainText } from '../../RichText'
import './listing-layouts.css'

const SOURCES = ['posts', 'case-studies', 'data-sheets', 'checklists', 'webinars', 'pillar-pages'] as const
type Item = { id: number; title: string; slug?: string | null; excerpt?: string | null; featuredImage?: unknown; content?: unknown }

const objects = <T,>(list: unknown): T[] => (Array.isArray(list) ? list.filter((v): v is T => Boolean(v) && typeof v === 'object') : [])

/** The card text: the first 20 words of the excerpt, else of the content (Elementor "excerpt length" 20). */
const excerptOf = (item: Item) => {
  const text = (item.excerpt?.trim() || plainText(item.content as never)).replace(/\s+/g, ' ').trim()
  return text.split(' ').slice(0, 20).join(' ')
}

/**
 * Cards with sidebar (Elementor "archive-blogs" 42494, used by Knowledge Hub and the tag pages):
 * two-column cards (image, title, excerpt, Read More) beside a Tags and Categories sidebar, which
 * comes first on phones (Categories hidden there). No breadcrumbs, as on kanerika.com.
 */
export async function SidebarListing({ archive, template }: { archive: Archive; template: ListingTemplate }) {
  const linker = await getLinker()
  const source = SOURCES.find((s) => s === template.source) ?? 'posts'
  const perPage = Math.min(48, Math.max(2, template.perPage || 10))
  const where: Where = source === 'posts' ? { categories: { in: withDescendants(linker, archive.term.id) } } : {}
  const grid = await latest(source, perPage, where, archive.page)
  if (archive.page > 1 && !grid.docs.length) notFound()

  const s = template.sidebar
  const tags = objects<Tag>(s?.tags)
  const categories = objects<Category>(s?.categories)
  const readMore = s?.readMoreLabel?.trim() || 'Read More'
  const pageHref = (n: number) => (n <= 1 ? archive.basePath : `${archive.basePath}page/${n}/`)

  return (
    <div className="blx blx--sidebar">
      <h1 className="bl-sr">{archive.term.name}</h1>
      <section className="blx-sb">
        <div className="ks-wrap blx-sb__row">
          <div className="blx-sb__main">
            {grid.docs.length ? (
              <div className="blx-sb__grid">
                {(grid.docs as unknown as Item[]).map((item, i) => (
                  <article className="blx-ac" key={item.id}>
                    <div className="blx-ac__image">
                      <Media fallback media={item.featuredImage as MediaType} priority={i < 2} size="medium" />
                    </div>
                    <div className="blx-ac__text">
                      <h2 className="blx-ac__title">
                        <Link className="bl-stretch" href={docPath(linker, source, item as never)}>
                          {item.title}
                        </Link>
                      </h2>
                      <p className="blx-ac__excerpt">{excerptOf(item)}</p>
                      <span aria-hidden="true" className="blx-ac__more">
                        {readMore}
                        <svg fill="none" height="10" viewBox="0 0 16 14" width="11">
                          <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                        </svg>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="blx-sb__empty">It seems we can’t find what you’re looking for.</p>
            )}
            {grid.totalPages > 1 ? (
              <nav aria-label="Pagination" className="bl-pages">
                {Array.from({ length: grid.totalPages }, (_, i) => i + 1).map((n) =>
                  n === archive.page ? (
                    <span aria-current="page" className="bl-pages__current" key={n}>
                      {n}
                    </span>
                  ) : (
                    <Link href={pageHref(n)} key={n}>
                      {n}
                    </Link>
                  ),
                )}
              </nav>
            ) : null}
          </div>
          <aside className="blx-sb__side">
            {tags.length ? (
              <div className="blx-sb__block">
                <h2 className="blx-sb__heading">{s?.tagsHeading || 'Tags'}</h2>
                <div className="blx-sb__chips">
                  {tags.map((t) => (
                    <Link className="blx-chip" href={termPath(linker, 'tags', t)} key={t.id}>
                      {t.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            {categories.length ? (
              <div className="blx-sb__block blx-sb__block--cats">
                <h2 className="blx-sb__heading">{s?.categoriesHeading || 'Categories'}</h2>
                <ul className="blx-sb__chips">
                  {categories.map((c) => (
                    <li className="blx-chip" key={c.id}>
                      <Link href={termPath(linker, 'categories', c)}>{c.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </div>
  )
}
