import React from 'react'

import type { Checklist, DataSheet, PillarPage } from '@/payload-types'

import { Breadcrumbs, DownloadCTA } from '../blocks'
import { Media } from '../Media'
import { headingsOf, RichText } from '../RichText'

const crumbs: Record<string, { label: string; href: string }> = {
  checklists: { label: 'Checklists', href: '/resources/checklists/' },
  'data-sheets': { label: 'Datasheets', href: '/resources/datasheet/' },
  'pillar-pages': { label: 'Knowledge Hub', href: '/knowledge-hub/ai-ml-gen-ai/' },
}

/** Checklists, datasheets and knowledge-hub pillar pages. */
export function ResourceTemplate({
  collection,
  doc,
}: {
  collection: 'checklists' | 'data-sheets' | 'pillar-pages'
  doc: Checklist | DataSheet | PillarPage
}) {
  const download =
    'checklist_download_link' in doc
      ? doc.checklist_download_link
      : 'datasheet_download_link' in doc
        ? doc.datasheet_download_link
        : null
  const toc = collection === 'pillar-pages' ? headingsOf(doc.content) : []

  return (
    <article>
      <header className="hero">
        <div className="container hero__split">
          <div>
            <Breadcrumbs items={[crumbs[collection], { label: doc.title }]} />
            <p className="eyebrow eyebrow--light">{crumbs[collection].label}</p>
            <h1>{doc.title}</h1>
            {download ? (
              <a href={download} className="btn btn--accent" target="_blank" rel="noopener noreferrer">
                Download {collection === 'checklists' ? 'Checklist' : 'Datasheet'}
              </a>
            ) : null}
          </div>
          <Media media={doc.featuredImage} className="hero__image" priority />
        </div>
      </header>

      <div className={`container section ${toc.length ? 'layout-sidebar' : 'container--narrow'}`}>
        {toc.length ? (
          <aside className="toc">
            <nav aria-label="Table of contents">
              <p className="toc__title">Table of Contents</p>
              <ol>
                {toc.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`}>{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        ) : null}
        <div className="article">
          <RichText data={doc.content} />
          <DownloadCTA href={download} label="Download Now" />
        </div>
      </div>
    </article>
  )
}
