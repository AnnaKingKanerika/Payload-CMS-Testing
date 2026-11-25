import type { Block } from 'payload'

import { linkField, mediaField } from '../fields'

/**
 * A banner with a gradient heading, text and button on the left and an image on the right
 * (kanerika.com home: "Microsoft Funding for Your Data and AI Initiatives").
 */
export const CtaBanner: Block = {
  slug: 'ctaBanner',
  labels: { singular: 'CTA Banner', plural: 'CTA Banners' },
  interfaceName: 'CtaBannerSection',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'heading', label: 'Heading', type: 'textarea', required: true, admin: { width: '50%', rows: 2 } },
        {
          name: 'mobileHeading',
          label: 'Heading on mobile',
          type: 'textarea',
          admin: { width: '50%', rows: 2, description: 'Optional shorter heading for phones.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'text', label: 'Text', type: 'textarea', admin: { width: '50%', rows: 4 } },
        {
          name: 'mobileText',
          label: 'Text on mobile',
          type: 'textarea',
          admin: { width: '50%', rows: 4, description: 'Optional shorter text for phones.' },
        },
      ],
    },
    linkField('button', 'Button', { style: 'blue' }),
    {
      type: 'row',
      fields: [
        mediaField('image', 'Image', { admin: { width: '50%' } }),
        mediaField('background', 'Background image', { admin: { width: '50%', description: 'Covers the whole section.' } }),
      ],
    },
  ],
}
