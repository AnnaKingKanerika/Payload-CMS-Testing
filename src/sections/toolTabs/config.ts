import type { Block } from 'payload'

import { linkField, mediaField } from '../fields'

/**
 * Tool Tabs (kanerika.com home, "Assessment / ROI Calculator"): a soft gradient band with pill
 * tabs; each tab has a gradient heading, text and button on the left and a picture on the right.
 */
export const ToolTabs: Block = {
  slug: 'toolTabs',
  labels: { singular: 'Tool Tabs', plural: 'Tool Tabs' },
  interfaceName: 'ToolTabsSection',
  fields: [
    {
      name: 'tabs',
      label: 'Tabs',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Tab', plural: 'Tabs' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        { name: 'label', label: 'Tab label', type: 'text', required: true },
        { name: 'heading', label: 'Heading', type: 'text', admin: { description: 'Shown in gradient colours.' } },
        { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 3 } },
        {
          name: 'mobileText',
          label: 'Shorter text (mobile)',
          type: 'textarea',
          admin: { rows: 2, description: 'Empty: the text above.' },
        },
        linkField('button', 'Button', { style: 'gradient' }),
        mediaField('image', 'Picture'),
      ],
    },
  ],
}
