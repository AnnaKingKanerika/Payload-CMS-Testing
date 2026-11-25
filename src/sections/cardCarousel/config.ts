import type { Block } from 'payload'

import { autoplayField, linkField, mediaField, perViewField } from '../fields'

/** Card styles (and section backgrounds) used on kanerika.com's home page. */
export const CARD_VARIANTS = [
  { label: 'Industry cards (image, title, text, arrow)', value: 'industry' },
  { label: 'Partner cards (image, text, arrow)', value: 'partner' },
  { label: 'Recognition badges (image, text)', value: 'recognition' },
] as const

/**
 * A heading, a carousel of cards and a button below (kanerika.com home: Industries, Strategic
 * Partnerships, Recognitions & Achievements). The style sets the card design and the background.
 */
export const CardCarousel: Block = {
  slug: 'cardCarousel',
  labels: { singular: 'Card Carousel', plural: 'Card Carousels' },
  interfaceName: 'CardCarouselSection',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'heading', label: 'Heading', type: 'text', admin: { width: '65%' } },
        {
          name: 'variant',
          label: 'Style',
          type: 'select',
          required: true,
          defaultValue: 'industry',
          options: [...CARD_VARIANTS],
          admin: { width: '35%' },
        },
      ],
    },
    {
      name: 'cards',
      label: 'Cards',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Card', plural: 'Cards' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        mediaField('image', 'Image', { required: true }),
        {
          name: 'title',
          label: 'Title',
          type: 'text',
          admin: { description: 'Shown on industry cards.' },
        },
        { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 2 } },
        {
          name: 'url',
          label: 'Link',
          type: 'text',
          admin: { placeholder: '/industries/banking/', description: 'The whole card links here (industry and partner cards).' },
        },
      ],
    },
    linkField('button', 'Button below', { style: 'blue' }),
    perViewField(4, 2, 1),
    autoplayField(5),
  ],
}
