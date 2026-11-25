'use client'

import { useConfig, useDocumentInfo } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './styles.scss'

/**
 * "View listing page" button for a category: shown when a published listing page template
 * (Reuse Templates > Listing page) uses the category, as a list column and in the sidebar.
 */

type Assigned = Map<number, { id: number; title: string }[]>

// One request shared by every row of the list; refreshed after a few seconds, so a template
// published meanwhile shows up when the list or a category is opened again.
let cache: Promise<Assigned> | null = null
let loadedAt = 0

const loadAssigned = (api: string): Promise<Assigned> => {
  if (cache && Date.now() - loadedAt > 5000) cache = null
  if (!cache) loadedAt = Date.now()
  cache ??= fetch(
    `${api}/reuse-templates?where[templateType][equals]=listing&where[_status][equals]=published&depth=0&limit=100&pagination=false`,
    { credentials: 'include' },
  )
    .then((r) => (r.ok ? r.json() : { docs: [] }))
    .then(({ docs }: { docs: { id: number; title: string; listing?: { categories?: (number | { id: number })[] | null } | null }[] }) => {
      const map: Assigned = new Map()
      for (const t of docs) {
        for (const c of t.listing?.categories ?? []) {
          const id = typeof c === 'object' ? c.id : c
          map.set(id, [...(map.get(id) ?? []), { id: t.id, title: t.title }])
        }
      }
      return map
    })
    .catch(() => {
      cache = null
      return new Map()
    })
  return cache
}

function useAssigned(categoryId: number | string | undefined) {
  const { config } = useConfig()
  const [templates, setTemplates] = useState<{ id: number; title: string }[] | null>(null)
  useEffect(() => {
    if (!categoryId) return
    let live = true
    void loadAssigned(`${config.serverURL}${config.routes.api}`).then((map) => {
      if (live) setTemplates(map.get(Number(categoryId)) ?? [])
    })
    return () => {
      live = false
    }
  }, [categoryId, config.serverURL, config.routes.api])
  return templates
}

const viewHref = (id: number | string) => `/next/view-category?id=${encodeURIComponent(String(id))}`

const Icon = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
    <path d="M9 2h5v5M14 2 7 9M12 9.5V14H2V4h4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
  </svg>
)

/** List column "Listing page". */
export function ListingCell({ rowData }: { rowData?: { id?: number | string } }) {
  const templates = useAssigned(rowData?.id)
  if (!rowData?.id || !templates?.length) return <span className="kc-catlink__none">—</span>
  return (
    <a
      className="kc-catlink__btn kc-catlink__btn--small"
      href={viewHref(rowData.id)}
      onClick={(e) => e.stopPropagation()}
      rel="noopener noreferrer"
      target="_blank"
    >
      View listing page <Icon />
    </a>
  )
}

/** Sidebar box on the category edit screen. */
export function ListingField() {
  const { id } = useDocumentInfo()
  const { config } = useConfig()
  const templates = useAssigned(id)
  if (!id || templates === null) return null
  return (
    <div className="kc-catlink field-type">
      <p className="kc-catlink__label">Listing page</p>
      {templates.length ? (
        <>
          <a className="kc-catlink__btn" href={viewHref(id)} rel="noopener noreferrer" target="_blank">
            View listing page <Icon />
          </a>
          <p className="kc-catlink__note">
            Layout:{' '}
            {templates.map((t, i) => (
              <React.Fragment key={t.id}>
                {i ? ', ' : null}
                <a href={`${config.routes.admin}/collections/reuse-templates/${t.id}`}>{t.title}</a>
              </React.Fragment>
            ))}
          </p>
        </>
      ) : (
        <p className="kc-catlink__note">
          No listing page template uses this category yet. Add it in a Reuse Template of the type “Listing page”.
        </p>
      )}
    </div>
  )
}
