import type { CollectionConfig } from 'payload'

import { editorsOnly, loggedIn } from '../access'

/**
 * OLD list, no longer written to: the website's forms now save in Payload Form → Submissions
 * (Form Builder entries, src/lib/forms/saveEntry.ts). Hidden; kept until its entries are copied
 * there (scripts/forms/move-submissions.ts), then it can be removed.
 *
 * Entries of the site's forms, like Elementor's Form Submissions in WordPress: the
 * "Let’s Transform Your Business" form on listing pages posts to /next/form, which saves them here.
 * Visitors cannot read or change entries; editors can read and delete them.
 */
export const FormSubmissions: CollectionConfig = {
  slug: 'form-submissions',
  labels: { singular: 'Form Submission', plural: 'Form Submissions' },
  admin: {
    hidden: true,
    useAsTitle: 'name',
    group: 'Forms',
    defaultColumns: ['name', 'email', 'organization', 'page', 'createdAt'],
    description: 'Entries sent from the website’s forms. They are saved by the website, not typed in here.',
  },
  access: {
    read: loggedIn,
    create: () => false,
    update: () => false,
    delete: editorsOnly,
  },
  timestamps: true,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Full name', type: 'text', required: true, admin: { width: '50%', readOnly: true } },
        { name: 'organization', label: 'Organization', type: 'text', admin: { width: '50%', readOnly: true } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', label: 'Organization email', type: 'email', required: true, admin: { width: '50%', readOnly: true } },
        { name: 'phone', label: 'Callback phone', type: 'text', admin: { width: '50%', readOnly: true } },
      ],
    },
    {
      // Request forms (e.g. "Write for us"): the option chosen, such as Guest Post.
      name: 'requirement',
      label: 'Requirement',
      type: 'text',
      admin: { readOnly: true, condition: (data) => Boolean(data?.requirement) },
    },
    { name: 'message', label: 'Queries', type: 'textarea', admin: { readOnly: true } },
    {
      type: 'row',
      fields: [
        { name: 'form', label: 'Form', type: 'text', admin: { width: '34%', readOnly: true } },
        { name: 'page', label: 'Page title', type: 'text', admin: { width: '33%', readOnly: true } },
        { name: 'pageUrl', label: 'Page URL', type: 'text', admin: { width: '33%', readOnly: true } },
      ],
    },
    { name: 'consent', label: 'Agreed to marketing messages', type: 'checkbox', admin: { readOnly: true } },
    {
      // The Elementor forms' hidden fields: where the visitor came from (ads / campaigns).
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
    },
  ],
}
