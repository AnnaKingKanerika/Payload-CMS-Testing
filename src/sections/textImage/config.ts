import type { Block } from 'payload'

import { mediaField, spacingField } from '../fields'

/**
 * Text and image: heading, intro and a bullet list (bold label + text) on the left, an image on
 * the right (below on phones). kanerika.com: "Topics we welcome" (submit-guest-blog).
 */
export const TextImage: Block = {
  slug: 'textImage',
  labels: { singular: 'Text and Image', plural: 'Text and Image' },
  interfaceName: 'TextImageSection',
  fields: [
    { name: 'heading', label: 'Heading', type: 'text' },
    { name: 'intro', label: 'Intro', type: 'textarea', admin: { rows: 2 } },
    {
      name: 'points',
      label: 'Bullet points',
      type: 'array',
      labels: { singular: 'Point', plural: 'Points' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Bold label', type: 'text', admin: { width: '35%', placeholder: 'AI and Machine Learning:' } },
            { name: 'text', label: 'Text', type: 'text', admin: { width: '65%' } },
          ],
        },
      ],
    },
    mediaField('image', 'Image'),
    spacingField(80, 80, 40, 40),
  ],
}
