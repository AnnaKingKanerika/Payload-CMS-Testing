import type { TextField } from 'payload'

/** ACF url / oembed -> text field with URL validation. */
export const urlField = (
  name: string,
  label: string,
  opts: { required?: boolean; description?: string } = {},
): TextField => ({
  name,
  label,
  type: 'text',
  required: opts.required,
  admin: opts.description ? { description: opts.description } : undefined,
  validate: (value: string | null | undefined, { required }: { required?: boolean }) => {
    if (!value) return required ? 'This field is required.' : true
    try {
      const u = new URL(value)
      return u.protocol === 'http:' || u.protocol === 'https:' ? true : 'Use an http(s) URL.'
    } catch {
      return 'Enter a valid URL, starting with https://'
    }
  },
})
