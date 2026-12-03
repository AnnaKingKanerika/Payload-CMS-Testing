import type { Field } from 'payload'

/**
 * The Elementor forms' hidden fields: where the visitor came from (ads / campaigns). Shared by the
 * site's own form entries (FormSubmissions) and the Form Builder submissions (plugins/index.ts).
 */
export const trackingField = (): Field => ({
  name: 'tracking',
  label: 'Campaign tracking (UTM / GCLID)',
  type: 'group',
  admin: { readOnly: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'utm_source', label: 'UTM Source', type: 'text', admin: { width: '33%' } },
        { name: 'utm_medium', label: 'UTM Medium', type: 'text', admin: { width: '33%' } },
        { name: 'utm_campaign', label: 'UTM Campaign', type: 'text', admin: { width: '34%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'utm_term', label: 'UTM Term', type: 'text', admin: { width: '33%' } },
        { name: 'utm_content', label: 'UTM Content', type: 'text', admin: { width: '33%' } },
        { name: 'gclid', label: 'GCLID', type: 'text', admin: { width: '34%' } },
      ],
    },
  ],
})
