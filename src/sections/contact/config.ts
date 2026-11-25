import type { Block } from 'payload'

import { mediaField } from '../fields'

/** "Let's Transform Your Business" contact section (same form as the listing and blog pages). */
export const ContactSection: Block = {
  slug: 'contactSection',
  labels: { singular: 'Contact Form', plural: 'Contact Forms' },
  interfaceName: 'ContactSectionBlock',
  fields: [
    { name: 'heading', label: 'Heading', type: 'text', defaultValue: 'Let’s Transform Your Business' },
    mediaField('image', 'Image', { admin: { description: 'Shown left of the form (hidden on mobile).' } }),
    { name: 'consent', label: 'Consent checkbox text', type: 'textarea' },
    { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Submit' },
    {
      name: 'formName',
      label: 'Form name',
      type: 'text',
      defaultValue: 'Home page',
      admin: { description: 'Shown with each entry in Form Submissions.' },
    },
  ],
}
