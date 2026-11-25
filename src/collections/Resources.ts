import { createContentType } from './createContentType'
import { urlField } from '../fields/url'

/** WordPress: checklist (URL /checklists/{slug}/). ACF group "Checklist". */
export const Checklists = createContentType({
  slug: 'checklists',
  singular: 'Checklist',
  plural: 'Checklists',
  wpType: 'checklist',
  urlPrefix: '/checklists',
  taxonomies: ['categories', 'tags', 'domains', 'industries', 'services'],
  hasAuthor: true,
  metaBoxes: [
    {
      label: 'Checklist',
      fields: [urlField('checklist_download_link', 'Checklist Download Link', { required: true })],
    },
  ],
})

/** WordPress: datasheet-page (URL /datasheets/{slug}/). ACF group "Datasheet Custom Fields". */
export const DataSheets = createContentType({
  slug: 'data-sheets',
  singular: 'Data Sheet',
  plural: 'Data Sheets',
  wpType: 'datasheet-page',
  urlPrefix: '/datasheets',
  taxonomies: ['categories'],
  metaBoxes: [
    {
      label: 'Datasheet Custom Fields',
      fields: [urlField('datasheet_download_link', 'Datasheet Download Link', { required: true })],
    },
  ],
})

/** WordPress: knowledge-hub (URL /knowledge-hub/{slug}/). No ACF fields. */
export const PillarPages = createContentType({
  slug: 'pillar-pages',
  singular: 'Pillar Page',
  plural: 'Pillar Pages',
  wpType: 'knowledge-hub',
  urlPrefix: '/knowledge-hub',
  taxonomies: ['categories'],
})
