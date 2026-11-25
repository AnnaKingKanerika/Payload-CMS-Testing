import type { Block } from 'payload'

import { mediaField, perViewField } from '../fields'

/** A strip of client logos that scrolls continuously (kanerika.com home, below the hero). */
export const LogoStrip: Block = {
  slug: 'logoStrip',
  labels: { singular: 'Logo Strip', plural: 'Logo Strips' },
  interfaceName: 'LogoStripSection',
  fields: [
    {
      name: 'logos',
      label: 'Logos',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Logo', plural: 'Logos' },
      fields: [
        {
          type: 'row',
          fields: [
            mediaField('image', 'Logo', { required: true, admin: { width: '50%' } }),
            {
              name: 'height',
              label: 'Height (px)',
              type: 'number',
              defaultValue: 67,
              min: 20,
              max: 120,
              admin: { width: '25%' },
            },
            { name: 'url', label: 'Link (optional)', type: 'text', admin: { width: '25%' } },
          ],
        },
      ],
    },
    perViewField(8, 2, 3),
    {
      name: 'speed',
      label: 'Seconds per logo',
      type: 'number',
      defaultValue: 2,
      min: 0.5,
      max: 10,
      admin: { description: 'How fast the strip moves (time for one logo to pass).' },
    },
  ],
}
