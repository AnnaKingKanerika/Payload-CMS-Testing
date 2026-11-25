import type { Block } from 'payload'

import { spacingField } from '../fields'

/**
 * Two-column table: centred heading and intro, then rows of "item" and "text" with alternating
 * white / light-blue rows (cards on phones). kanerika.com: "Writing guidelines & quality checklist".
 */
export const GuidelinesTable: Block = {
  slug: 'guidelinesTable',
  labels: { singular: 'Table (two columns)', plural: 'Tables (two columns)' },
  interfaceName: 'GuidelinesTableSection',
  fields: [
    { name: 'heading', label: 'Heading', type: 'text' },
    { name: 'intro', label: 'Intro', type: 'textarea', admin: { rows: 2 } },
    {
      type: 'row',
      fields: [
        { name: 'itemLabel', label: 'First column heading', type: 'text', defaultValue: 'Item', admin: { width: '50%' } },
        { name: 'textLabel', label: 'Second column heading', type: 'text', defaultValue: 'Guideline', admin: { width: '50%' } },
      ],
    },
    {
      name: 'rows',
      label: 'Rows',
      type: 'array',
      labels: { singular: 'Row', plural: 'Rows' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Item', type: 'text', required: true, admin: { width: '30%' } },
            { name: 'text', label: 'Text', type: 'textarea', required: true, admin: { width: '70%', rows: 2 } },
          ],
        },
      ],
    },
    spacingField(80, 48, 40, 40),
  ],
}
