import type { Block } from 'payload'

import { autoplayField, linkField, mediaField } from '../fields'

/**
 * "Customer Success Stories" band: a heading over a background image and a one-at-a-time slider
 * of case studies (text and two buttons on the left, image card with three numbers on the right).
 */
export const CaseStudySlider: Block = {
  slug: 'caseStudySlider',
  labels: { singular: 'Case Study Slider', plural: 'Case Study Sliders' },
  interfaceName: 'CaseStudySliderSection',
  fields: [
    { name: 'heading', label: 'Heading', type: 'text', defaultValue: 'Customer Success Stories Across Industries' },
    mediaField('background', 'Background image', { admin: { description: 'Covers the whole band (dark image: the text is white).' } }),
    {
      name: 'slides',
      label: 'Case studies',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Case study', plural: 'Case studies' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'title', label: 'Title', type: 'text', required: true, admin: { width: '65%' } },
            {
              name: 'titleHighlight',
              label: 'Coloured words',
              type: 'text',
              admin: { width: '35%', description: 'Part of the title shown in coral, e.g. "Toyotalift’s".' },
            },
          ],
        },
        { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 3 } },
        linkField('primaryButton', 'First button', { style: 'orange' }),
        linkField('secondaryButton', 'Second button', { style: 'outline' }),
        mediaField('image', 'Image', { admin: { description: 'Shown in the card on the right (about 524 × 224).' } }),
        {
          name: 'stats',
          label: 'Numbers',
          type: 'array',
          maxRows: 3,
          labels: { singular: 'Number', plural: 'Numbers' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'value', label: 'Number', type: 'text', required: true, admin: { width: '25%', placeholder: '90' } },
                { name: 'suffix', label: 'Suffix', type: 'text', admin: { width: '20%', placeholder: '%' } },
                { name: 'label', label: 'Label', type: 'text', required: true, admin: { width: '55%', placeholder: 'Data Accuracy Throughout' } },
              ],
            },
          ],
        },
      ],
    },
    autoplayField(0),
  ],
}
