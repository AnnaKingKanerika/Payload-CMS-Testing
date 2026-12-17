import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

export const CUSTOM_CODE_SLUG = 'custom-code'

/** A path rule: one address per line, "*" for any characters (e.g. /services/*). */
const validatePaths = (value: unknown, { siblingData }: { siblingData?: { showOn?: string } }) => {
  if (siblingData?.showOn === 'all') return true
  const lines = String(value ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (!lines.length) return 'Add at least one page address, e.g. /product/susan/'
  const bad = lines.find((l) => !l.startsWith('/'))
  return bad ? `Addresses start with "/": ${bad}` : true
}

/**
 * Custom Code (like Elementor → Custom Code): HTML, CSS and scripts added to the website's pages,
 * in the head or the body, on every page or only on some. Administrators only: code here runs on
 * the website for every visitor.
 */
export const CustomCode: CollectionConfig = {
  slug: CUSTOM_CODE_SLUG,
  labels: { singular: 'Custom Code', plural: 'Custom Codes' },
  admin: {
    useAsTitle: 'title',
    group: 'Tools',
    defaultColumns: ['title', 'active', 'location', 'showOn', 'priority', 'updatedAt'],
    description:
      'Code added to the website (like Elementor → Custom Code): tracking tags, chat widgets, small scripts and styles. Only switched-on snippets run. Changes show on the next page load.',
  },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  versions: { maxPerDoc: 20 },
  // Deleting moves a snippet to the Trash first (restorable), with its versions.
  trash: true,
  defaultSort: 'priority',
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'code',
      type: 'code',
      required: true,
      admin: {
        language: 'html',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on', fontSize: 13 },
        description: 'HTML as Elementor took it: <script>, <style>, <noscript> or other tags.',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: { description: 'Why this code is here, or why it is off.' },
    },
    {
      name: 'active',
      label: 'Switched on',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Off: kept here, not added to the website.',
        // A switch in the list, to turn snippets on or off without opening them.
        components: { Cell: '/components/admin/CustomCodeToggle#CustomCodeToggle' },
      },
    },
    {
      name: 'location',
      type: 'select',
      required: true,
      defaultValue: 'body_end',
      options: [
        { label: '<head>', value: 'head' },
        { label: 'Start of <body>', value: 'body_start' },
        { label: 'End of <body>', value: 'body_end' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'priority',
      type: 'number',
      defaultValue: 1,
      min: 1,
      max: 10,
      admin: { position: 'sidebar', description: '1 runs first.' },
    },
    {
      name: 'showOn',
      label: 'Show on',
      type: 'radio',
      required: true,
      defaultValue: 'all',
      options: [
        { label: 'Entire site', value: 'all' },
        { label: 'Only these pages', value: 'include' },
        { label: 'Every page except these', value: 'exclude' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'paths',
      label: 'Pages',
      type: 'textarea',
      validate: validatePaths as never,
      admin: {
        position: 'sidebar',
        condition: (_, s) => s?.showOn !== 'all',
        description: 'One address per line, e.g. /product/susan/ or /services/* (all pages under /services/).',
      },
    },
    {
      name: 'wpId',
      label: 'WordPress snippet ID',
      type: 'number',
      index: true,
      admin: { position: 'sidebar', readOnly: true, description: 'Imported from Elementor → Custom Code.' },
    },
  ],
}
