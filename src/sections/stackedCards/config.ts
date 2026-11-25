import type { Block } from 'payload'

import { headingFields, linkField, mediaField } from '../fields'

/**
 * Cards that stack on top of each other while scrolling (kanerika.com home: "Production-Ready
 * AI Agents for Enterprise Use Cases"). Each card: icon, gradient title, text, image on a gradient panel.
 */
export const StackedCards: Block = {
  slug: 'stackedCards',
  labels: { singular: 'Stacked Cards', plural: 'Stacked Cards' },
  interfaceName: 'StackedCardsSection',
  fields: [
    ...headingFields('heading', 'Heading'),
    ...headingFields('mobileHeading', 'Heading on mobile'),
    { name: 'subheading', label: 'Subheading', type: 'text', admin: { description: 'Shown on desktop only.' } },
    {
      name: 'cards',
      label: 'Cards',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Card', plural: 'Cards' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            mediaField('icon', 'Icon', { admin: { width: '30%' } }),
            { name: 'title', label: 'Title', type: 'text', required: true, admin: { width: '70%' } },
          ],
        },
        { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 3 } },
        {
          name: 'shortText',
          label: 'Short text (mobile)',
          type: 'textarea',
          admin: { rows: 2, description: 'Shown instead of the text on mobile. Empty: the text is used.' },
        },
        mediaField('image', 'Image', { admin: { description: 'Shown on the gradient panel.' } }),
      ],
    },
    linkField('button', 'Button', { style: 'blue' }),
  ],
}
