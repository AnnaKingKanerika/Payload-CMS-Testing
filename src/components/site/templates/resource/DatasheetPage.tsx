import Link from 'next/link'
import React from 'react'

import type { DataSheet } from '@/payload-types'
import { getLinker, latest } from '@/lib/site/data'
import { docPath, termPath } from '@/lib/site/routes'

import { formatDate } from '../../blocks'
import { mediaURL } from '../../Media'
import { RichText } from '../../RichText'
import { CONSENT } from './ChecklistPage'
import { Crumbs } from './Crumbs'
import { DatasheetForm } from './DatasheetForm'
import './resource.css'

const Arrow = () => (
  <svg aria-hidden="true" className="rs-arrow" height="10" viewBox="0 0 14 10" width="14">
    <path d="M1 5h11.5M8.5 1 12.5 5l-4 4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
  </svg>
)

/**
 * Datasheet (Elementor single template "Datasheet Page" 91276): breadcrumbs; the featured image,
 * title and text beside the "Get Your Datasheet" form (sticky); then "Recent Datasheets" (the three
 * newest) and "View all Datasheets". The Previous / Next links of kanerika.com are left out.
 */
export async function DatasheetPage({ doc }: { doc: DataSheet }) {
  const linker = await getLinker()
  const recent = (await latest('data-sheets', 3)).docs
  const listing = [...linker.categories.values()].find((c) => c.slug === 'datasheets')
  const image = mediaURL(doc.featuredImage)
  const media = typeof doc.featuredImage === 'object' ? doc.featuredImage : null

  return (
    <article className="rs rs--datasheet">
      <div className="rs-crumbs-row rs-crumbs-row--datasheet">
        <div className="rs-wrap">
          <Crumbs items={[{ label: doc.title }]} />
        </div>
      </div>

      <div className="rs-wrap rs-ds">
        <div className="rs-ds__main">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={media?.alt ?? doc.title}
              className="rs-ds__image"
              fetchPriority="high"
              height={media?.height ?? undefined}
              src={image}
              width={media?.width ?? undefined}
            />
          ) : null}
          <h1 className="rs-ds__title">{doc.title}</h1>
          <RichText className="rs-ds__content" data={doc.content} />
        </div>
        <aside className="rs-ds__side">
          <div className="rs-ds__card">
            <p className="rs-ds__heading">Get Your Datasheet</p>
            <DatasheetForm consent={CONSENT} docId={doc.id} title={doc.title} />
          </div>
        </aside>
      </div>

      {recent.length ? (
        <section className="rs-recent">
          <div className="rs-wrap">
            <h2 className="rs-recent__heading">Recent Datasheets</h2>
            <div className="rs-recent__grid">
              {recent.map((d) => {
                const href = docPath(linker, 'data-sheets', d as never)
                const thumb = mediaURL(d.featuredImage, 'large') ?? mediaURL(d.featuredImage)
                return (
                  <article className="rs-card" key={d.id}>
                    <a className="rs-card__thumb" href={href} rel="noopener" tabIndex={-1} target="_blank">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {thumb ? <img alt="" loading="lazy" src={thumb} /> : null}
                    </a>
                    <div className="rs-card__text">
                      {d.publishedAt ? (
                        <time className="rs-card__date" dateTime={d.publishedAt}>
                          {formatDate(d.publishedAt)}
                        </time>
                      ) : null}
                      <h3 className="rs-card__title">
                        <a href={href} rel="noopener" target="_blank">
                          {d.title}
                        </a>
                      </h3>
                      <a className="rs-card__more" href={href} rel="noopener" target="_blank">
                        Read More <Arrow />
                      </a>
                    </div>
                  </article>
                )
              })}
            </div>
            <Link className="rs-recent__all" href={listing ? termPath(linker, 'categories', listing) : '/resources/datasheets/'}>
              View all Datasheets <Arrow />
            </Link>
          </div>
        </section>
      ) : null}
    </article>
  )
}
