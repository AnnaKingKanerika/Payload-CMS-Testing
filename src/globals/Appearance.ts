import type { Field, GlobalConfig } from 'payload'

import { isAdmin, loggedIn } from '../access'
import {
  DEFAULT_BODY,
  DEFAULT_BUTTONS,
  DEFAULT_COLORS,
  DEFAULT_FONTS,
  DEFAULT_HEADINGS,
  DEFAULT_LAYOUT,
  FONT_FALLBACKS,
  HEADING_KIT_OPTIONS,
  SITE_FONT_VARS,
} from '../lib/appearance/defaults'

export const APPEARANCE_SLUG = 'appearance'

/**
 * Appearance → Styles: the website's button styles, heading styles and brand colours, edited once
 * and used everywhere (src/lib/appearance/css.ts writes the CSS; every page prints it).
 *
 * - Brand colours set Elementor's global colours, which the migrated pages' CSS refers to
 *   thousands of times, and add --kc-color-<slug> variables.
 * - A heading style linked to h1–h6 or to an Elementor global font changes every heading that uses
 *   it; any heading style can also be picked on an Elementor heading widget ("Style").
 * - A button style can be picked on an Elementor button widget and in the Buttons block; the one
 *   marked "Site default" styles every button that has no style of its own.
 *
 * It starts with the styles the site already has (src/lib/appearance/defaults.ts), so nothing
 * changes until a style is edited. Saving clears the website's cache (src/lib/site/siteCache.ts).
 */

const COLOR_FIELD = '/components/admin/Appearance/ColorField#ColorField'

const slugField = (help: string): Field => ({
  name: 'slug',
  label: 'Class name',
  type: 'text',
  required: true,
  admin: { width: '35%', description: help },
  validate: (v: unknown) =>
    typeof v === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? true : 'Lower-case letters, numbers and dashes, e.g. "blue-outline".',
})

const color = (name: string, label: string, width = '33%'): Field => ({
  name,
  label,
  type: 'text',
  admin: { width, components: { Field: COLOR_FIELD } },
})

const background = (name = 'background', width = '25%'): Field => ({
  name,
  label: 'Background',
  type: 'select',
  options: [
    { label: 'One colour', value: 'solid' },
    { label: 'Gradient', value: 'gradient' },
    { label: 'None (transparent)', value: 'none' },
  ],
  admin: { width },
})

const stateFields = (): Field[] => [
  { type: 'row', fields: [background(), color('color', 'Colour', '25%'), color('gradientFrom', 'Gradient from', '25%'), color('gradientTo', 'Gradient to', '25%')] },
  { type: 'row', fields: [color('textColor', 'Text colour', '50%'), color('borderColor', 'Border colour', '50%')] },
]

const state = (name: 'hover' | 'active', label: string, description: string): Field => ({
  name,
  label,
  type: 'group',
  admin: { description },
  fields: stateFields(),
})

const slugsAreUnique = (value: unknown, kind: string): true | string => {
  const rows = Array.isArray(value) ? (value as Array<{ slug?: string | null }>) : []
  const seen = new Set<string>()
  for (const r of rows) {
    if (!r?.slug) continue
    if (seen.has(r.slug)) return `Two ${kind} have the class name "${r.slug}". Each needs its own.`
    seen.add(r.slug)
  }
  return true
}
const uniqueSlugs = (kind: string) => (value: unknown) => slugsAreUnique(value, kind)

/** "Font": a font of the Fonts tab, stored as its key (src/components/admin/Appearance/Fonts.tsx). */
const fontField = (width: string, name = 'font', label = 'Font'): Field => ({
  name,
  label,
  type: 'text',
  admin: { width, components: { Field: '/components/admin/Appearance/Fonts#FontSelect' } },
})
const WEIGHTS = ['300', '400', '500', '600', '700', '800', '900'].map((w) => ({ label: w, value: w }))
const TRANSFORMS = ['none', 'uppercase', 'lowercase', 'capitalize'].map((t) => ({ label: t, value: t }))
const RowLabel = '/components/admin/RowLabel#RowLabel'

const buttons: Field = {
  name: 'buttons',
  label: 'Button styles',
  type: 'array',
  labels: { singular: 'Button style', plural: 'Button styles' },
  defaultValue: DEFAULT_BUTTONS,
  validate: (value: unknown) => {
    const rows = Array.isArray(value) ? (value as Array<{ siteDefault?: boolean | null }>) : []
    if (rows.filter((r) => r?.siteDefault).length > 1) return 'Only one button style can be the site default.'
    return slugsAreUnique(value, 'button styles')
  },
  admin: {
    initCollapsed: true,
    components: { RowLabel },
    description:
      'Choose a style on any Elementor button (Style) or in the Buttons block. Editing a style here changes every button that uses it. In HTML, use the class kc-btn--<class name>.',
  },
  fields: [
    { name: 'preview', type: 'ui', admin: { components: { Field: '/components/admin/Appearance/Preview#ButtonPreview' } } },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '40%' } },
        slugField('Used in the pages: changing it unlinks the buttons that use it.'),
        {
          name: 'siteDefault',
          label: 'Site default',
          type: 'checkbox',
          admin: { width: '25%', description: 'Every Elementor button and form button with no style of its own.' },
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Normal',
      fields: [
        ...stateFields(),
        {
          type: 'row',
          fields: [
            { name: 'gradientAngle', label: 'Gradient angle (°)', type: 'number', min: 0, max: 360, admin: { width: '25%', placeholder: '90' } },
            { name: 'borderWidth', label: 'Border width (px)', type: 'number', min: 0, max: 10, admin: { width: '25%' } },
            { name: 'radius', label: 'Corner radius (px)', type: 'number', min: 0, max: 999, admin: { width: '25%', description: '999 = round' } },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Text and size',
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            fontField('34%'),
            { name: 'weight', label: 'Weight', type: 'select', options: WEIGHTS, admin: { width: '22%' } },
            { name: 'fontSize', label: 'Size (px)', type: 'number', min: 8, max: 60, admin: { width: '22%' } },
            { name: 'letterSpacing', label: 'Letter spacing (px)', type: 'number', min: -2, max: 10, admin: { width: '22%', step: 0.1 } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'transform', label: 'Letters', type: 'select', options: TRANSFORMS, admin: { width: '20%' } },
            { name: 'paddingY', label: 'Padding top / bottom (px)', type: 'number', min: 0, max: 80, admin: { width: '20%' } },
            { name: 'paddingX', label: 'Padding left / right (px)', type: 'number', min: 0, max: 120, admin: { width: '20%' } },
            { name: 'height', label: 'Fixed height (px)', type: 'number', min: 0, max: 200, admin: { width: '20%', description: 'Round icon buttons.' } },
            { name: 'minWidth', label: 'Min. width (px)', type: 'number', min: 0, max: 600, admin: { width: '20%' } },
          ],
        },
        { name: 'mobileFullWidth', label: 'Full width on phones', type: 'checkbox' },
      ],
    },
    state('hover', 'Hover', 'Mouse over and keyboard focus. Empty values keep the normal look.'),
    state('active', 'Pressed / open', 'While clicked, and on open dropdowns. Empty values keep the normal look.'),
  ],
}

const cssLength = (v: unknown) =>
  v == null || v === '' || (typeof v === 'string' && /^-?\d*\.?\d+(px|rem|em|%|vw)?$/.test(v.trim()))
    ? true
    : 'A number, or a number with px, rem, em or %, e.g. 32px.'

const sizePair = (size: string, lh: string, label: string): Field => ({
  type: 'row',
  fields: [
    { name: size, label: `${label} size`, type: 'text', validate: cssLength, admin: { width: '50%', placeholder: label === 'Desktop' ? 'e.g. 32px, 2rem' : 'empty = as above' } },
    { name: lh, label: `${label} line height`, type: 'text', validate: cssLength, admin: { width: '50%', placeholder: label === 'Desktop' ? 'e.g. 130%, 1.3' : 'empty = as above' } },
  ],
})

const headings: Field = {
  name: 'headings',
  label: 'Heading styles',
  type: 'array',
  labels: { singular: 'Heading style', plural: 'Heading styles' },
  defaultValue: DEFAULT_HEADINGS,
  validate: uniqueSlugs('heading styles'),
  admin: {
    initCollapsed: true,
    components: { RowLabel },
    description:
      'Linked styles change every heading of that kind on the Elementor pages (e.g. all h2 without their own font). Any style can also be chosen on an Elementor heading (Style). In HTML, use the class kc-heading--<class name>.',
  },
  fields: [
    { name: 'preview', type: 'ui', admin: { components: { Field: '/components/admin/Appearance/Preview#HeadingPreview' } } },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '30%' } },
        slugField('Used in the pages: changing it unlinks the headings that use it.'),
        {
          name: 'kit',
          label: 'Applies to',
          type: 'select',
          options: HEADING_KIT_OPTIONS.filter((o) => o.value),
          admin: { width: '35%', description: 'Empty: only where this style is chosen.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        fontField('30%'),
        { name: 'weight', label: 'Weight', type: 'select', options: WEIGHTS, admin: { width: '15%' } },
        { name: 'transform', label: 'Letters', type: 'select', options: TRANSFORMS, admin: { width: '15%' } },
        { name: 'letterSpacing', label: 'Letter spacing', type: 'text', validate: cssLength, admin: { width: '15%', placeholder: 'e.g. 0.5px' } },
        color('color', 'Colour', '25%'),
      ],
    },
    sizePair('size', 'lineHeight', 'Desktop'),
    sizePair('sizeTablet', 'lineHeightTablet', 'Tablet'),
    sizePair('sizeMobile', 'lineHeightMobile', 'Phone'),
  ],
}

const colors: Field = {
  name: 'colors',
  label: 'Brand colours',
  type: 'array',
  labels: { singular: 'Colour', plural: 'Colours' },
  defaultValue: DEFAULT_COLORS,
  validate: uniqueSlugs('colours'),
  admin: {
    initCollapsed: false,
    components: { RowLabel },
    description:
      'The Elementor global colours: the pages use them everywhere, so a change here recolours the whole site. Each is also the CSS variable --kc-color-<class name>.',
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '30%' } },
        slugField('CSS variable --kc-color-<name>.'),
        color('value', 'Colour', '35%'),
      ],
    },
    { name: 'kit', type: 'text', admin: { hidden: true } },
  ],
}

const WEIGHT_OPTIONS = ['100', '200', '300', '400', '500', '600', '700', '800', '900'].map((w) => ({ label: w, value: w }))

/** Fonts, like Elementor → Custom Fonts: every "Font" choice of this page lists them. */
const fonts: Field = {
  name: 'fonts',
  label: 'Fonts',
  type: 'array',
  labels: { singular: 'Font', plural: 'Fonts' },
  defaultValue: DEFAULT_FONTS,
  validate: (value: unknown) => {
    const rows = Array.isArray(value) ? (value as Array<{ slug?: string | null; source?: string | null; name?: string | null }>) : []
    const own = rows.find((r) => r?.source === 'site' && !(r.slug && SITE_FONT_VARS[r.slug]))
    if (own) return `“${own.name || own.slug}” is not built into the website: choose Google Fonts or Uploaded files.`
    return slugsAreUnique(value, 'fonts')
  },
  admin: {
    initCollapsed: true,
    components: { RowLabel },
    description:
      'The fonts the buttons, headings and body text can use. Space Grotesk and Schibsted Grotesk are kanerika.com’s and built into the website. Add a Google font by its exact name (fonts.google.com), or upload font files (.woff2 is best).',
  },
  fields: [
    { name: 'preview', type: 'ui', admin: { components: { Field: '/components/admin/Appearance/Fonts#FontPreview' } } },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Font name', type: 'text', required: true, admin: { width: '35%', placeholder: 'e.g. Inter' } },
        {
          name: 'slug',
          label: 'Key',
          type: 'text',
          required: true,
          admin: { width: '25%', description: 'Saved in the styles that use it: changing it unlinks them.' },
          validate: (v: unknown) =>
            typeof v === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) ? true : 'Lower-case letters, numbers and dashes, e.g. "inter".',
        },
        {
          name: 'source',
          label: 'Loaded from',
          type: 'select',
          required: true,
          defaultValue: 'google',
          options: [
            { label: 'Google Fonts', value: 'google' },
            { label: 'Uploaded files', value: 'file' },
            { label: 'Built into the website', value: 'site' },
          ],
          admin: { width: '20%' },
        },
        {
          name: 'fallback',
          label: 'If it cannot load',
          type: 'select',
          defaultValue: 'sans-serif',
          options: FONT_FALLBACKS.map((f) => ({ label: f, value: f })),
          admin: { width: '20%' },
        },
      ],
    },
    {
      name: 'weights',
      label: 'Weights',
      type: 'text',
      admin: {
        placeholder: '400, 600, 700',
        description: 'The weights to load, from 100 (thin) to 900 (black). Load only the ones used: each one adds to the page.',
        condition: (_, sibling) => sibling?.source !== 'file',
      },
      validate: (v: unknown) =>
        v == null || v === '' || (typeof v === 'string' && v.split(/[\s,;]+/).filter(Boolean).every((w) => /^[1-9]00$/.test(w)))
          ? true
          : 'Weights like 400, 600, 700.',
    },
    {
      name: 'files',
      label: 'Font files',
      type: 'array',
      labels: { singular: 'File', plural: 'Files' },
      admin: { condition: (_, sibling) => sibling?.source === 'file', description: 'One file per weight and style.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'file',
              label: 'File',
              type: 'upload',
              relationTo: 'media',
              required: true,
              filterOptions: { mimeType: { contains: 'font' } },
              admin: { width: '50%' },
            },
            { name: 'weight', label: 'Weight', type: 'select', defaultValue: '400', options: WEIGHT_OPTIONS, admin: { width: '25%' } },
            {
              name: 'style',
              label: 'Style',
              type: 'select',
              defaultValue: 'normal',
              options: [
                { label: 'Normal', value: 'normal' },
                { label: 'Italic', value: 'italic' },
              ],
              admin: { width: '25%' },
            },
          ],
        },
      ],
    },
  ],
}

/** Elementor Site Settings → Typography: Body and Links (kanerika.com's values to start with). */
const body: Field = {
  name: 'body',
  label: false,
  type: 'group',
  fields: [
    {
      type: 'collapsible',
      label: 'Body text',
      fields: [
        {
          type: 'row',
          fields: [
            { ...fontField('30%'), defaultValue: DEFAULT_BODY.font } as Field,
            { name: 'weight', label: 'Weight', type: 'select', options: WEIGHTS, defaultValue: DEFAULT_BODY.weight, admin: { width: '15%' } },
            { name: 'size', label: 'Size', type: 'text', validate: cssLength, defaultValue: DEFAULT_BODY.size, admin: { width: '15%', placeholder: 'e.g. 16px' } },
            { name: 'lineHeight', label: 'Line height', type: 'text', validate: cssLength, admin: { width: '15%', placeholder: 'e.g. 150%' } },
            { ...color('color', 'Colour', '25%'), defaultValue: DEFAULT_BODY.color } as Field,
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Links',
      fields: [
        {
          type: 'row',
          fields: [
            { ...fontField('34%', 'linkFont'), defaultValue: DEFAULT_BODY.linkFont } as Field,
            color('linkColor', 'Colour', '33%'),
            color('linkHoverColor', 'Hover colour', '33%'),
          ],
        },
      ],
    },
  ],
}

const widthField = (name: string, label: string, def: number | null | undefined): Field => ({
  name,
  label,
  type: 'number',
  min: 300,
  max: 2560,
  defaultValue: def ?? undefined,
  admin: { width: '33%', step: 10 },
})

/** Elementor Site Settings → Layout (kanerika.com's values to start with). */
const layout: Field = {
  name: 'layout',
  label: false,
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        widthField('contentWidth', 'Content width, desktop (px)', DEFAULT_LAYOUT.contentWidth),
        widthField('contentWidthTablet', 'Content width, tablet (px)', DEFAULT_LAYOUT.contentWidthTablet),
        widthField('contentWidthMobile', 'Content width, phone (px)', DEFAULT_LAYOUT.contentWidthMobile),
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'widgetSpace',
          label: 'Space between widgets (px)',
          type: 'number',
          min: 0,
          max: 120,
          defaultValue: DEFAULT_LAYOUT.widgetSpace ?? undefined,
          admin: { width: '33%' },
        },
      ],
    },
  ],
}

export const Appearance: GlobalConfig = {
  slug: APPEARANCE_SLUG,
  label: 'Appearance',
  admin: {
    group: 'Tools',
    description:
      'The website’s look, as set on kanerika.com: buttons, headings, body text, colours, fonts and layout. Editing a style changes every place that uses it, after Save. Earlier versions are in the Versions tab.',
  },
  access: {
    read: loggedIn,
    update: isAdmin,
  },
  versions: { max: 30 },
  fields: [
    {
      type: 'tabs',
      tabs: [
        { label: 'Buttons', fields: [buttons] },
        { label: 'Headings', fields: [headings] },
        {
          label: 'Body text and links',
          description:
            'The text of the Elementor pages that has no font of its own (Site Settings → Typography on kanerika.com). Headings are in the Headings tab.',
          fields: [body],
        },
        { label: 'Brand colours', fields: [colors] },
        { label: 'Fonts', fields: [fonts] },
        {
          label: 'Layout',
          description:
            'The widest a section’s content gets, and the space between widgets, on every Elementor page (Site Settings → Layout on kanerika.com). Tablets are screens up to 1024px wide, phones up to 767px.',
          fields: [layout],
        },
      ],
    },
  ],
}
