import type { Field } from 'payload'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * A colour field for editor blocks (hex code with a colour picker, src/components/admin/ColorField).
 * Empty = the block's default colour. Blocks apply it as a CSS variable / inline style.
 */
export const colorField = (name: string, label: string, opts: { description?: string; width?: string } = {}): Field => ({
  name,
  label,
  type: 'text',
  validate: (v: unknown) => (!v || (typeof v === 'string' && HEX.test(v)) ? true : 'Use a hex code such as #ffb100.'),
  admin: {
    ...(opts.width ? { width: opts.width } : {}),
    description: opts.description,
    components: { Field: '/components/admin/ColorField#ColorField' },
  },
})

/** Only valid hex colours reach the page (style attributes). */
export const safeColor = (v: unknown): string | undefined => (typeof v === 'string' && HEX.test(v) ? v : undefined)
