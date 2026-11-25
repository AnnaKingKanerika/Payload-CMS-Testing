import type { Block } from 'payload'

import { mediaField, spacingField } from '../fields'

/**
 * Icon features: a heading and items with an icon, an optional title and a text.
 * "List": icon beside one line of text, in two columns (kanerika.com "Why write for Kanerika?").
 * "Cards": light-blue cards in one row, big icon beside a title and text ("3 Simple Steps…").
 */
export const IconFeatures: Block = {
  slug: 'iconFeatures',
  labels: { singular: 'Icon Features', plural: 'Icon Features' },
  interfaceName: 'IconFeaturesSection',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'heading', label: 'Heading', type: 'text', admin: { width: '70%' } },
        {
          name: 'layout',
          label: 'Layout',
          type: 'select',
          defaultValue: 'list',
          options: [
            { label: 'List (two columns)', value: 'list' },
            { label: 'Cards (one row)', value: 'cards' },
          ],
          admin: { width: '30%' },
        },
      ],
    },
    {
      name: 'items',
      label: 'Items',
      type: 'array',
      labels: { singular: 'Item', plural: 'Items' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            mediaField('icon', 'Icon', { admin: { width: '30%' } }),
            { name: 'title', label: 'Title', type: 'text', admin: { width: '70%', description: 'Cards only (optional).' } },
          ],
        },
        { name: 'text', label: 'Text', type: 'textarea', required: true, admin: { rows: 2 } },
      ],
    },
    spacingField(80, 80, 40, 40),
  ],
}
