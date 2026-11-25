import type { Block } from 'payload'

import { mediaField } from '../fields'

/**
 * Request form: small heading, orange heading, an image beside the form (hidden on phones) and the
 * fields Name, Organization Email, Organization Name, a "requirement" choice and Message. Entries
 * are saved in Form Submissions; after sending, a thank-you panel replaces the form.
 * kanerika.com: "Collaborate with Kanerika" (submit-guest-blog, guest post requests).
 */
export const RequestForm: Block = {
  slug: 'requestForm',
  labels: { singular: 'Request Form', plural: 'Request Forms' },
  interfaceName: 'RequestFormSection',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'eyebrow', label: 'Small heading', type: 'text', admin: { width: '40%', placeholder: 'Get Started Today' } },
        { name: 'heading', label: 'Heading', type: 'text', admin: { width: '60%', placeholder: 'Collaborate with Kanerika' } },
      ],
    },
    mediaField('image', 'Image', { admin: { description: 'Left of the form (hidden on phones).' } }),
    {
      type: 'row',
      fields: [
        { name: 'choiceLabel', label: 'Choice field label', type: 'text', defaultValue: 'Select Requirment', admin: { width: '40%' } },
        {
          name: 'formName',
          label: 'Form name',
          type: 'text',
          defaultValue: 'Write for us Form',
          admin: { width: '30%', description: 'Shown with each entry in Form Submissions.' },
        },
        { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Submit', admin: { width: '30%' } },
      ],
    },
    {
      name: 'choices',
      label: 'Choices',
      type: 'array',
      labels: { singular: 'Choice', plural: 'Choices' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [{ name: 'label', label: 'Choice', type: 'text', required: true }],
    },
    {
      type: 'collapsible',
      label: 'Thank-you panel (after sending)',
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'thanksTitle', label: 'Title', type: 'text', defaultValue: 'Thanks for your interest!', admin: { width: '50%' } },
            { name: 'thanksText', label: 'Text', type: 'text', defaultValue: 'We will get in touch with you shortly', admin: { width: '50%' } },
          ],
        },
        {
          name: 'thanksLinks',
          label: 'Buttons',
          type: 'array',
          labels: { singular: 'Button', plural: 'Buttons' },
          admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', label: 'Text', type: 'text', required: true, admin: { width: '40%' } },
                { name: 'url', label: 'URL', type: 'text', required: true, admin: { width: '60%' } },
              ],
            },
          ],
        },
        {
          name: 'connectLabel',
          label: 'Social icons heading',
          type: 'text',
          defaultValue: 'Let’s connect!',
          admin: { description: 'The icons are the footer’s social links. Empty: no icons.' },
        },
      ],
    },
  ],
}
