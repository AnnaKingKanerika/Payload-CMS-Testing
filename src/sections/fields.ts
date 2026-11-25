import type { Field } from 'payload'

/**
 * Field helpers shared by the page sections (src/sections/*), so every section edits links,
 * images and headings the same way.
 */

/** Button styles used on kanerika.com (src/sections/sections.css, .ks-btn--*). */
export const BUTTON_STYLES = [
  { label: 'Blue', value: 'blue' },
  { label: 'Gradient (purple → orange)', value: 'gradient' },
  { label: 'Orange', value: 'orange' },
  { label: 'Outline (white)', value: 'outline' },
] as const
export type ButtonStyle = (typeof BUTTON_STYLES)[number]['value']

/** A button / link: text, URL, optional new tab and style. */
export const linkField = (
  name = 'button',
  label = 'Button',
  { style = 'blue', withStyle = true }: { style?: ButtonStyle; withStyle?: boolean } = {},
): Field => ({
  name,
  label,
  type: 'group',
  admin: { hideGutter: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', label: 'Text', type: 'text', admin: { width: '40%' } },
        { name: 'url', label: 'URL', type: 'text', admin: { width: '60%', placeholder: '/contact-us/' } },
      ],
    },
    {
      type: 'row',
      fields: [
        ...(withStyle
          ? [{ name: 'style', label: 'Style', type: 'select', defaultValue: style, options: [...BUTTON_STYLES], admin: { width: '50%' } } as Field]
          : []),
        { name: 'newTab', label: 'Open in a new tab', type: 'checkbox', admin: { width: '50%', style: { alignSelf: 'flex-end' } } },
      ],
    },
  ],
})

/** An image or file from the Media library. */
export const mediaField = (name: string, label: string, extra: Partial<Field> = {}): Field =>
  ({ name, label, type: 'upload', relationTo: 'media', ...extra }) as Field

/** A heading with an optional coloured phrase (shown in the section's accent colour). */
export const headingFields = (name = 'heading', label = 'Heading'): Field[] => [
  {
    type: 'row',
    fields: [
      { name, label, type: 'text', admin: { width: '65%' } },
      {
        name: `${name}Highlight`,
        label: 'Coloured words',
        type: 'text',
        admin: { width: '35%', description: 'Part of the heading shown in colour, e.g. "AI Agents".' },
      },
    ],
  },
]

/** Slides per view in a carousel, per screen size. */
export const perViewField = (desktop: number, tablet: number, mobile: number): Field => ({
  name: 'perView',
  label: 'Cards per view',
  type: 'group',
  admin: { hideGutter: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'desktop', label: 'Desktop', type: 'number', defaultValue: desktop, min: 1, max: 10, admin: { width: '33%' } },
        { name: 'tablet', label: 'Tablet', type: 'number', defaultValue: tablet, min: 1, max: 6, admin: { width: '33%' } },
        { name: 'mobile', label: 'Mobile', type: 'number', defaultValue: mobile, min: 1, max: 4, admin: { width: '33%' } },
      ],
    },
  ],
})

/** Autoplay for a carousel (seconds between slides; 0 = off). */
export const autoplayField = (seconds: number): Field => ({
  name: 'autoplay',
  label: 'Autoplay (seconds, 0 = off)',
  type: 'number',
  defaultValue: seconds,
  min: 0,
  max: 30,
})

/** Hide a whole section on a screen size (Elementor's Responsive > Hide on). */
export const visibilityField: Field = {
  name: 'hideOn',
  label: 'Hide on',
  type: 'select',
  hasMany: true,
  options: [
    { label: 'Desktop', value: 'desktop' },
    { label: 'Tablet', value: 'tablet' },
    { label: 'Mobile', value: 'mobile' },
  ],
}

/** Anchor for links to the section (#id). */
export const anchorField: Field = {
  name: 'anchor',
  label: 'Anchor ID',
  type: 'text',
  admin: { description: 'Lets links jump here with #anchor-id.' },
}

/**
 * Space above and below a section in px, per screen size (Elementor's container padding), for
 * sections whose spacing differs from page to page. Read with spacingStyle() (ui.tsx).
 */
export const spacingField = (top: number, bottom: number, topMobile: number, bottomMobile: number): Field => ({
  name: 'spacing',
  label: 'Space above / below (px)',
  type: 'group',
  admin: { hideGutter: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'top', label: 'Top', type: 'number', defaultValue: top, min: 0, admin: { width: '25%' } },
        { name: 'bottom', label: 'Bottom', type: 'number', defaultValue: bottom, min: 0, admin: { width: '25%' } },
        { name: 'topMobile', label: 'Top (mobile)', type: 'number', defaultValue: topMobile, min: 0, admin: { width: '25%' } },
        { name: 'bottomMobile', label: 'Bottom (mobile)', type: 'number', defaultValue: bottomMobile, min: 0, admin: { width: '25%' } },
      ],
    },
  ],
})
