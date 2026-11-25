import { createContentType } from './createContentType'
import { image } from '../fields/shared'
import { urlField } from '../fields/url'

/** A PDF kept in Media; visitors get it after the download form (it opens in a new tab). */
const pdfField = (name: string, label: string) => ({
  ...image(name, label),
  filterOptions: { mimeType: { equals: 'application/pdf' } },
  admin: { description: 'Visitors get this file after filling in the download form (it opens in a new tab).' },
})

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
      fields: [
        pdfField('checklist_pdf', 'Checklist PDF'),
        urlField('checklist_download_link', 'Checklist Download Link', {
          description: 'Only needed when the file is somewhere else. The PDF above is used first.',
        }),
      ],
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
      fields: [
        pdfField('datasheet_pdf', 'Datasheet PDF'),
        urlField('datasheet_download_link', 'Datasheet Download Link', {
          description: 'Only needed when the file is somewhere else. The PDF above is used first.',
        }),
      ],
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
