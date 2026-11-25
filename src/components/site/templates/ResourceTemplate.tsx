import React from 'react'

import type { Checklist, DataSheet, PillarPage } from '@/payload-types'

import { ChecklistPage } from './resource/ChecklistPage'
import { DatasheetPage } from './resource/DatasheetPage'
import { KnowledgeHubPage } from './resource/KnowledgeHubPage'

/**
 * Checklists, datasheets and Knowledge Hub pillar pages, each laid out like its kanerika.com
 * Elementor single template (src/components/site/templates/resource/).
 */
export function ResourceTemplate({
  collection,
  doc,
  query = {},
}: {
  collection: 'checklists' | 'data-sheets' | 'pillar-pages'
  doc: Checklist | DataSheet | PillarPage
  query?: Record<string, string | string[] | undefined>
}) {
  if (collection === 'checklists') return <ChecklistPage doc={doc as Checklist} />
  if (collection === 'data-sheets') return <DatasheetPage doc={doc as DataSheet} />
  const topic = Array.isArray(query.topic) ? query.topic[0] : query.topic
  return <KnowledgeHubPage doc={doc as PillarPage} topic={topic} />
}
