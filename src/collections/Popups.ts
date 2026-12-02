import type { CollectionConfig, Field } from 'payload'

import { editorsOnly } from '../access'
import { elementorEditor, elementorLayoutField } from '../elementor/blocks'
import { slug } from '../fields/shared'
import { contentCollections } from '../lib/site/routes'

/**
 * Popups, like Elementor Pro's: content shown in a window over the page.
 *
 * Opens when a visitor clicks a link pointing to it (#popup-<slug>, or the old Elementor popup links
 * of the migrated pages), and/or by itself: after some seconds, after scrolling, after a time without
 * activity, when the visitor is about to leave, or after a form is sent. Shown on the whole site or on
 * chosen pages, with exceptions, and at most as often as set. The website part is
 * src/components/site/popups (one small script; a popup's content is loaded only when it opens).
 */

const CONTENT_TYPE_OPTIONS = [
  { label: 'Pages', value: 'pages' },
  { label: 'Posts', value: 'posts' },
  { label: 'Case Studies', value: 'case-studies' },
  { label: 'Checklists', value: 'checklists' },
  { label: 'Data Sheets', value: 'data-sheets' },
  { label: 'Pillar Pages', value: 'pillar-pages' },
  { label: 'Webinars', value: 'webinars' },
] as const

const pathsField = (name: string, label: string, description: string): Field => ({
  name,
  label,
  type: 'array',
  labels: { singular: 'URL', plural: 'URLs' },
  admin: { description, initCollapsed: false },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'path', label: 'URL path', type: 'text', required: true, admin: { width: '60%', placeholder: '/services/' } },
        {
          name: 'children',
          label: 'Also the pages under it',
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '40%', style: { alignSelf: 'center' } },
        },
      ],
    },
  ],
})

const whenOn = (name: string) => (_: unknown, sibling: Record<string, unknown>) => Boolean(sibling?.[name])

export const Popups: CollectionConfig = {
  slug: 'popups',
  labels: { singular: 'Popup', plural: 'Popups' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'active', 'slug', 'updatedAt'],
    group: 'Manage',
    description:
      'Windows shown over the website. Open one from any button or link with the link #popup-<slug>, or let it open by itself (Opens when / Shows on).',
  },
  access: {
    read: () => true,
    create: editorsOnly,
    update: editorsOnly,
    delete: editorsOnly,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'active',
      label: 'Active',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
        description: 'Off: the popup never opens, not even from its links. Turn on when it is ready.',
      },
    },
    slug(),
    {
      name: 'linkHelp',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '/components/admin/PopupLinkHelp#PopupLinkHelp' } },
    },
    {
      name: 'wpId',
      label: 'Elementor popup ID',
      type: 'number',
      index: true,
      admin: { position: 'sidebar', readOnly: true, condition: (d) => Boolean(d?.wpId), description: 'The old kanerika.com links to this popup open it.' },
    },
    { ...elementorLayoutField },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              name: 'content',
              label: 'Content',
              type: 'richText',
              editor: elementorEditor,
              admin: { description: 'Text, images, buttons, videos, or layout blocks.' },
            },
            {
              name: 'form',
              label: 'Form',
              type: 'relationship',
              relationTo: 'forms',
              admin: { description: 'Optional: a form from Payload Form → All Forms, shown below the content.' },
            },
          ],
        },
        {
          label: 'Opens when',
          description: 'A popup always opens from links to it. It can also open by itself: tick any of these.',
          fields: [
            {
              name: 'triggers',
              type: 'group',
              label: false,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'onDelay', label: 'After some time on the page', type: 'checkbox', admin: { width: '50%' } },
                    { name: 'delay', label: 'Seconds', type: 'number', min: 0, defaultValue: 10, admin: { width: '25%', condition: whenOn('onDelay') } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'onScroll', label: 'After scrolling down', type: 'checkbox', admin: { width: '50%' } },
                    { name: 'scroll', label: 'Percent of the page', type: 'number', min: 1, max: 100, defaultValue: 50, admin: { width: '25%', condition: whenOn('onScroll') } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'onInactivity', label: 'After a time without activity', type: 'checkbox', admin: { width: '50%' } },
                    { name: 'inactivity', label: 'Seconds', type: 'number', min: 1, defaultValue: 15, admin: { width: '25%', condition: whenOn('onInactivity') } },
                  ],
                },
                { name: 'onExit', label: 'When the visitor is about to leave (mouse moves to the top of the window)', type: 'checkbox' },
                {
                  name: 'afterForms',
                  label: 'After one of these forms is sent',
                  type: 'text',
                  hasMany: true,
                  admin: { description: 'Form names as in Payload Form → All Forms, e.g. "FLIP Support Page". Press Enter after each.' },
                },
                {
                  name: 'openSelector',
                  label: 'Also open on clicks on (CSS selector)',
                  type: 'text',
                  admin: { description: 'Advanced. E.g. #open_contact_popup or .book-demo-btn', placeholder: '#my-button' },
                },
              ],
            },
          ],
        },
        {
          label: 'Shows on',
          description: 'Where the popup may open by itself. Links to a popup open it on any page.',
          fields: [
            {
              name: 'display',
              type: 'group',
              label: false,
              fields: [
                {
                  name: 'showOn',
                  label: 'Show on',
                  type: 'radio',
                  defaultValue: 'selected',
                  options: [
                    { label: 'The whole site', value: 'everywhere' },
                    { label: 'Only the pages chosen below', value: 'selected' },
                  ],
                },
                {
                  type: 'collapsible',
                  label: 'Include',
                  admin: { condition: (_: unknown, s: Record<string, unknown>) => s?.showOn === 'selected' },
                  fields: [
                    {
                      name: 'includeDocs',
                      label: 'Pages and posts',
                      type: 'relationship',
                      relationTo: [...contentCollections],
                      hasMany: true,
                    },
                    pathsField('includePaths', 'URLs', 'E.g. /services/ with "Also the pages under it" for every service page.'),
                    {
                      name: 'includeTypes',
                      label: 'Every item of these content types',
                      type: 'select',
                      hasMany: true,
                      options: [...CONTENT_TYPE_OPTIONS],
                    },
                    { name: 'includeCategories', label: 'Posts in these categories', type: 'relationship', relationTo: 'categories', hasMany: true },
                  ],
                },
                {
                  type: 'collapsible',
                  label: 'Exclude',
                  fields: [
                    { name: 'excludeDocs', label: 'Pages and posts', type: 'relationship', relationTo: [...contentCollections], hasMany: true },
                    pathsField('excludePaths', 'URLs', 'Never opens by itself on these.'),
                    { name: 'excludeTypes', label: 'Every item of these content types', type: 'select', hasMany: true, options: [...CONTENT_TYPE_OPTIONS] },
                    { name: 'excludeCategories', label: 'Posts in these categories', type: 'relationship', relationTo: 'categories', hasMany: true },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'frequency',
                      label: 'Opens by itself at most',
                      type: 'select',
                      defaultValue: 'session',
                      options: [
                        { label: 'Every page view', value: 'always' },
                        { label: 'Once per visit', value: 'session' },
                        { label: 'Once every few days', value: 'days' },
                        { label: 'Once only', value: 'once' },
                      ],
                      admin: { width: '50%' },
                    },
                    {
                      name: 'days',
                      label: 'Days',
                      type: 'number',
                      min: 1,
                      defaultValue: 1,
                      admin: { width: '25%', condition: (_: unknown, s: Record<string, unknown>) => s?.frequency === 'days' },
                    },
                  ],
                },
                {
                  name: 'hideAfterForm',
                  label: 'Stop opening by itself for a visitor who sent a form in it',
                  type: 'checkbox',
                  defaultValue: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Look',
          fields: [
            {
              name: 'look',
              type: 'group',
              label: false,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'width', label: 'Width (px)', type: 'number', defaultValue: 640, min: 200, admin: { width: '25%' } },
                    { name: 'radius', label: 'Corner radius (px)', type: 'number', defaultValue: 16, min: 0, admin: { width: '25%' } },
                    { name: 'padding', label: 'Inner spacing (px)', type: 'number', defaultValue: 0, min: 0, admin: { width: '25%' } },
                    {
                      name: 'background',
                      label: 'Background',
                      type: 'text',
                      defaultValue: '#ffffff',
                      admin: { width: '25%', placeholder: '#ffffff' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'animation',
                      label: 'Entrance',
                      type: 'select',
                      defaultValue: 'fade',
                      options: [
                        { label: 'None', value: 'none' },
                        { label: 'Fade in', value: 'fade' },
                        { label: 'Slide up', value: 'slideUp' },
                        { label: 'Zoom in', value: 'zoom' },
                      ],
                      admin: { width: '33%' },
                    },
                    {
                      name: 'position',
                      label: 'Position',
                      type: 'select',
                      defaultValue: 'center',
                      options: [
                        { label: 'Centre', value: 'center' },
                        { label: 'Bottom', value: 'bottom' },
                      ],
                      admin: { width: '33%' },
                    },
                  ],
                },
                { name: 'closeOnBackdrop', label: 'Close when clicking outside the popup', type: 'checkbox', defaultValue: true },
                { name: 'video', label: 'Video popup (dark backdrop, no white box)', type: 'checkbox', defaultValue: false },
                { name: 'css', label: 'Extra CSS', type: 'code', admin: { language: 'css', description: 'Optional. Applies to this popup only when written under .kc-popup-<slug>.' } },
              ],
            },
          ],
        },
      ],
    },
  ],
}
