import type { Field } from 'payload'
import type React from 'react'

import { colorField } from '../fields'
import type { RegistryEntry } from '../registry'
import {
  Accordion,
  type AccordionProps,
  Buttons,
  type ButtonsProps,
  Columns,
  type ColumnsProps,
  Grid,
  type GridProps,
  Group,
  type GroupProps,
  Row,
  type RowProps,
  Spacer,
  type SpacerProps,
  Stack,
  type StackProps,
  Tabs,
  type TabsProps,
} from './design.blocks'

/**
 * "design" blocks of the block library (WordPress-style inserter): Group, Columns, Row, Stack,
 * Grid, Tabs, Accordion, Buttons, Spacer. Containers hold their content as rich text fields.
 * Listed in registry.ts after the built-in entries; icons in design.icons.tsx, styles in design.css.
 * WordPress "More" and "Page Break" are left out: the excerpt is its own field here, and post pages
 * are never split into numbered pages.
 */

const content = (label = 'Content'): Field => ({ name: 'content', label, type: 'richText' })

const GAP_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Small (12px)', value: 'small' },
  { label: 'Medium (24px)', value: 'medium' },
  { label: 'Large (40px)', value: 'large' },
]
const gap = (width = '33%'): Field => ({ name: 'gap', label: 'Space between', type: 'select', defaultValue: 'medium', options: GAP_OPTIONS, admin: { width } })

/** A list of content items (Row, Stack, Grid). */
const items = (singular: string, minRows = 1): Field => ({
  name: 'items',
  label: `${singular}s`,
  type: 'array',
  minRows,
  labels: { singular, plural: `${singular}s` },
  admin: { initCollapsed: true },
  fields: [content()],
})

export const DESIGN_BLOCKS: RegistryEntry[] = [
  {
    kind: 'block',
    slug: 'group',
    label: 'Group',
    icon: 'group',
    category: 'design',
    keywords: ['container', 'box', 'section', 'wrapper', 'background', 'border'],
    Component: Group as React.ComponentType<GroupProps>,
    fields: [
      content(),
      {
        type: 'collapsible',
        label: 'Box style',
        admin: { initCollapsed: true, description: 'Empty colours = no background / theme text colour / no border.' },
        fields: [
          {
            type: 'row',
            fields: [
              colorField('backgroundColor', 'Background', { width: '33%' }),
              colorField('textColor', 'Text', { width: '33%' }),
              colorField('borderColor', 'Border', { width: '34%' }),
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'borderWidth', label: 'Border width (px)', type: 'number', min: 0, max: 20, admin: { width: '33%' } },
              { name: 'radius', label: 'Corner radius (px)', type: 'number', min: 0, max: 80, defaultValue: 12, admin: { width: '33%' } },
              {
                name: 'padding',
                label: 'Inner space',
                type: 'select',
                defaultValue: 'medium',
                options: [
                  { label: 'None', value: 'none' },
                  { label: 'Small (16px)', value: 'small' },
                  { label: 'Medium (28px)', value: 'medium' },
                  { label: 'Large (48px)', value: 'large' },
                ],
                admin: { width: '34%' },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'columns',
    label: 'Columns',
    icon: 'columns',
    category: 'design',
    keywords: ['layout', 'side by side', 'two columns', 'three columns', 'split'],
    Component: Columns as React.ComponentType<ColumnsProps>,
    fields: [
      {
        name: 'columns',
        label: 'Columns',
        type: 'array',
        minRows: 1,
        maxRows: 6,
        labels: { singular: 'Column', plural: 'Columns' },
        admin: { initCollapsed: true },
        fields: [
          { name: 'width', label: 'Width (%)', type: 'number', min: 5, max: 100, admin: { description: 'Empty = share the row equally.' } },
          content(),
        ],
      },
      {
        type: 'row',
        fields: [
          gap(),
          {
            name: 'verticalAlign',
            label: 'Vertical alignment',
            type: 'select',
            defaultValue: 'flex-start',
            options: [
              { label: 'Top', value: 'flex-start' },
              { label: 'Middle', value: 'center' },
              { label: 'Bottom', value: 'flex-end' },
              { label: 'Stretch (equal height)', value: 'stretch' },
            ],
            admin: { width: '33%' },
          },
          { name: 'stackOnMobile', label: 'One under the other on phones', type: 'checkbox', defaultValue: true, admin: { width: '34%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'row',
    label: 'Row',
    icon: 'row',
    category: 'design',
    keywords: ['horizontal', 'inline', 'flex', 'side by side'],
    Component: Row as React.ComponentType<RowProps>,
    fields: [
      items('Item', 1),
      {
        type: 'row',
        fields: [
          gap('25%'),
          {
            name: 'justify',
            label: 'Horizontal alignment',
            type: 'select',
            defaultValue: 'flex-start',
            options: [
              { label: 'Left', value: 'flex-start' },
              { label: 'Centre', value: 'center' },
              { label: 'Right', value: 'flex-end' },
              { label: 'Space between', value: 'space-between' },
            ],
            admin: { width: '25%' },
          },
          {
            name: 'align',
            label: 'Vertical alignment',
            type: 'select',
            defaultValue: 'center',
            options: [
              { label: 'Top', value: 'flex-start' },
              { label: 'Middle', value: 'center' },
              { label: 'Bottom', value: 'flex-end' },
            ],
            admin: { width: '25%' },
          },
          { name: 'wrap', label: 'Wrap to the next line when narrow', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'stack',
    label: 'Stack',
    icon: 'stack',
    category: 'design',
    keywords: ['vertical', 'column', 'flex', 'one under the other'],
    Component: Stack as React.ComponentType<StackProps>,
    fields: [
      items('Item', 1),
      {
        type: 'row',
        fields: [
          gap('50%'),
          {
            name: 'align',
            label: 'Horizontal alignment',
            type: 'select',
            defaultValue: 'stretch',
            options: [
              { label: 'Full width', value: 'stretch' },
              { label: 'Left', value: 'flex-start' },
              { label: 'Centre', value: 'center' },
              { label: 'Right', value: 'flex-end' },
            ],
            admin: { width: '50%' },
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'grid',
    label: 'Grid',
    icon: 'grid',
    category: 'design',
    keywords: ['cards', 'tiles', 'boxes', 'layout'],
    Component: Grid as React.ComponentType<GridProps>,
    fields: [
      items('Cell', 1),
      {
        type: 'row',
        fields: [
          {
            name: 'columns',
            label: 'Per row (desktop)',
            type: 'select',
            defaultValue: '3',
            options: ['2', '3', '4'].map((v) => ({ label: v, value: v })),
            admin: { width: '33%', description: 'Tablet: at most 2.' },
          },
          {
            name: 'columnsMobile',
            label: 'Per row (phones)',
            type: 'select',
            defaultValue: '1',
            options: ['1', '2'].map((v) => ({ label: v, value: v })),
            admin: { width: '33%' },
          },
          gap('34%'),
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'tabs',
    label: 'Tabs',
    icon: 'tabs',
    category: 'design',
    keywords: ['tabbed', 'switch', 'panels'],
    Component: Tabs as React.ComponentType<TabsProps>,
    fields: [
      {
        name: 'tabs',
        label: 'Tabs',
        type: 'array',
        minRows: 1,
        labels: { singular: 'Tab', plural: 'Tabs' },
        admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
        fields: [{ name: 'label', label: 'Tab title', type: 'text', required: true }, content()],
      },
      {
        name: 'style',
        label: 'Look',
        type: 'select',
        defaultValue: 'underline',
        options: [
          { label: 'Underlined tabs', value: 'underline' },
          { label: 'Pill buttons', value: 'pills' },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'accordion',
    label: 'Accordion',
    icon: 'accordion',
    category: 'design',
    keywords: ['collapse', 'expand', 'toggle', 'details', 'dropdown'],
    Component: Accordion as React.ComponentType<AccordionProps>,
    fields: [
      {
        name: 'items',
        label: 'Items',
        type: 'array',
        minRows: 1,
        labels: { singular: 'Item', plural: 'Items' },
        admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
        fields: [{ name: 'title', label: 'Title', type: 'text', required: true }, content()],
      },
      {
        type: 'row',
        fields: [
          { name: 'openFirst', label: 'First item open', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
          { name: 'oneAtATime', label: 'Only one open at a time', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'buttons',
    label: 'Buttons',
    icon: 'buttons',
    category: 'design',
    keywords: ['button', 'link', 'cta', 'call to action'],
    Component: Buttons as React.ComponentType<ButtonsProps>,
    fields: [
      {
        name: 'buttons',
        label: 'Buttons',
        type: 'array',
        minRows: 1,
        labels: { singular: 'Button', plural: 'Buttons' },
        admin: { initCollapsed: false, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'label', label: 'Text', type: 'text', required: true, admin: { width: '35%' } },
              { name: 'url', label: 'Link', type: 'text', required: true, admin: { width: '40%', placeholder: '/contact-us/ or https://…' } },
              {
                name: 'style',
                label: 'Style',
                type: 'select',
                defaultValue: 'gradient',
                options: [
                  { label: 'Gradient (purple → orange)', value: 'gradient' },
                  { label: 'Blue', value: 'blue' },
                  { label: 'Orange', value: 'orange' },
                  { label: 'Outline', value: 'outline' },
                ],
                admin: { width: '25%' },
              },
            ],
          },
          { name: 'newTab', label: 'Open in a new tab', type: 'checkbox', admin: { description: 'Empty: other websites open in a new tab.' } },
        ],
      },
      {
        name: 'align',
        label: 'Alignment',
        type: 'select',
        defaultValue: 'left',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Centre', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'spacer',
    label: 'Spacer',
    icon: 'spacer',
    category: 'design',
    keywords: ['space', 'gap', 'margin', 'blank'],
    Component: Spacer as React.ComponentType<SpacerProps>,
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'height', label: 'Height (px)', type: 'number', min: 0, max: 400, defaultValue: 40, admin: { width: '50%' } },
          { name: 'heightMobile', label: 'Height on phones (px)', type: 'number', min: 0, max: 400, admin: { width: '50%', description: 'Empty = same as desktop.' } },
        ],
      },
    ],
  },
]
