import type { Block } from 'payload'

import { headingFields, linkField, mediaField } from '../fields'

/**
 * Tabbed feature box (kanerika.com home, "FLIP: AI-Powered Workflow Automation Platform"):
 * a heading on a background image, then a light-blue box with pill tabs; each tab has an intro,
 * a list of items (the active one expands) and a picture that follows the active item.
 */
export const FlipTabs: Block = {
  slug: 'flipTabs',
  labels: { singular: 'Feature Tabs', plural: 'Feature Tabs' },
  interfaceName: 'FlipTabsSection',
  fields: [
    ...headingFields('heading', 'Heading'),
    {
      name: 'subheading',
      label: 'Subheading',
      type: 'text',
      admin: { description: 'Hidden on mobile.' },
    },
    mediaField('background', 'Background image', { admin: { description: 'Behind the heading (the heading is white).' } }),
    {
      name: 'tabs',
      label: 'Tabs',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Tab', plural: 'Tabs' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Tab label', type: 'text', required: true, admin: { width: '50%' } },
            {
              name: 'mobileLabel',
              label: 'Short label (mobile)',
              type: 'text',
              admin: { width: '50%', description: 'e.g. "Migration". Empty: the tab label.' },
            },
          ],
        },
        { name: 'introHeading', label: 'Intro heading', type: 'text', admin: { description: 'Gradient text. Hidden on mobile.' } },
        { name: 'introText', label: 'Intro text', type: 'textarea', admin: { rows: 2, description: 'Hidden on mobile.' } },
        {
          name: 'items',
          label: 'Items',
          type: 'array',
          labels: { singular: 'Item', plural: 'Items' },
          admin: {
            components: { RowLabel: '/components/admin/RowLabel#RowLabel' },
            description: 'Clickable list; the active item opens and its picture is shown.',
          },
          fields: [
            { name: 'title', label: 'Title', type: 'text', required: true },
            { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 2 } },
            {
              name: 'mobileText',
              label: 'Shorter text (mobile)',
              type: 'textarea',
              admin: { rows: 2, description: 'Empty: the text above.' },
            },
            mediaField('image', 'Picture', { admin: { description: 'Empty: the tab’s picture below.' } }),
          ],
        },
        {
          type: 'collapsible',
          label: 'Tab picture (for items without their own)',
          admin: { initCollapsed: true },
          fields: [
            mediaField('logo', 'Small logo', { admin: { description: 'Top-left of the white picture box (e.g. FLIP logo).' } }),
            mediaField('image', 'Picture'),
            {
              name: 'visualHtml',
              label: 'Animated graphic (SVG / HTML code)',
              type: 'code',
              admin: {
                language: 'html',
                description: 'Optional: inline SVG with its <style>, shown instead of the picture (e.g. the rotating FLIP diagram).',
              },
            },
          ],
        },
        linkField('button', 'Button', { style: 'blue' }),
      ],
    },
  ],
}
