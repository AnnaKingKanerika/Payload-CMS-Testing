import type { Block } from 'payload'

import { autoplayField, linkField, mediaField } from '../fields'

/** Home hero: full-height video slides with a heading, text and button, and stat cards at the bottom. */
export const HeroSlider: Block = {
  slug: 'heroSlider',
  labels: { singular: 'Hero Slider', plural: 'Hero Sliders' },
  interfaceName: 'HeroSliderSection',
  fields: [
    {
      name: 'slides',
      label: 'Slides',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Slide', plural: 'Slides' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        mediaField('logo', 'Client logo', { admin: { description: 'Optional: shown in a white box above the heading.' } }),
        {
          name: 'title',
          label: 'Heading',
          type: 'textarea',
          required: true,
          admin: { rows: 2, description: 'The first slide’s heading is the page’s H1.' },
        },
        { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 2 } },
        { name: 'narrow', label: 'Narrow heading (620px)', type: 'checkbox', defaultValue: false },
        linkField('button', 'Button', { style: 'gradient' }),
        {
          type: 'row',
          fields: [
            mediaField('video', 'Background video', { admin: { width: '50%', description: 'MP4, plays muted in a loop.' } }),
            mediaField('poster', 'Poster image', { admin: { width: '50%', description: 'Shown until the video plays.' } }),
          ],
        },
      ],
    },
    {
      name: 'stats',
      label: 'Stat cards',
      type: 'array',
      maxRows: 4,
      labels: { singular: 'Stat', plural: 'Stats' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'value', label: 'Number', type: 'text', required: true, admin: { width: '35%', placeholder: '700+' } },
            { name: 'label', label: 'Label', type: 'text', required: true, admin: { width: '65%', placeholder: 'Workflows Automated' } },
          ],
        },
      ],
    },
    autoplayField(8),
  ],
}
