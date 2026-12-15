import type { CollectionConfig } from 'payload'

import { editorsOnly } from '../access'
import { slug } from '../fields/shared'

/**
 * Popups (Reuse Templates → Popups): kanerika.com's "Webinar Registration and Booking Popup"
 * (Elementor 167797), same look, without Elementor. Its slides: the visitor's Microsoft Bookings
 * calendar (same as the Booking Calendar block) and one slide per On-Going webinar ticked under
 * Webinars → Popup Slide, in their Slide order, with that webinar's own Register form. Nothing of it is in the page until it opens: pages carry only its open rules
 * (src/components/site/popups).
 */
export const Popups: CollectionConfig = {
  slug: 'popups',
  labels: { singular: 'Popup', plural: 'Popups' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'active', 'updatedAt'],
    group: 'Manage',
    description: 'Windows over the website. A link to #popup-<slug> opens one on any page.',
  },
  access: { read: () => true, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Off: never opens, not even from its links.' },
    },
    slug(),
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Booking',
          name: 'booking',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'show', label: 'Show the booking slide', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
                {
                  name: 'order',
                  label: 'Slide order',
                  type: 'number',
                  defaultValue: 1,
                  admin: { width: '50%', description: 'Lower shows first. Webinar slides have their own (Webinars → Popup Slide).' },
                },
              ],
            },
            { name: 'photo', label: 'Photo (left, above the results)', type: 'upload', relationTo: 'media' },
            {
              name: 'stats',
              label: 'Results (shown one after another, left side)',
              type: 'array',
              labels: { singular: 'Result', plural: 'Results' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', type: 'text', required: true, admin: { width: '30%', placeholder: '$1.2M' } },
                    { name: 'text', type: 'text', required: true, admin: { width: '70%' } },
                  ],
                },
              ],
            },
            { name: 'logos', label: 'Client logos (scrolling, left side)', type: 'upload', relationTo: 'media', hasMany: true },
          ],
        },
        {
          label: 'Webinar slides',
          name: 'webinar',
          description:
            'One slide per On-Going webinar with "Show as a popup slide" ticked (Webinars → Popup Slide): its Desktop banner, its Featured Image on phones, its heading and its own Register form (entries in Payload Form → Submissions under "Webinar Register Form", with the webinar title as Page title, so {{page_title}} in that form\'s emails names the webinar). None ticked: only the booking slide.',
          fields: [{ name: 'subheading', type: 'text', admin: { description: 'Below each webinar heading. Not shown on phones.' } }],
        },
        {
          label: 'Opens when',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'delay',
                  label: 'Opens by itself after (seconds)',
                  type: 'number',
                  min: 0,
                  admin: { width: '33%', description: 'Empty: only from links / clicks.' },
                },
                {
                  name: 'frequency',
                  label: 'Opens by itself at most',
                  type: 'select',
                  defaultValue: 'session',
                  options: [
                    { label: 'Once per visit', value: 'session' },
                    { label: 'Once a day', value: 'day' },
                    { label: 'Every page view', value: 'always' },
                  ],
                  admin: { width: '33%' },
                },
                {
                  name: 'selector',
                  label: 'Also opens on clicks on (CSS selector)',
                  type: 'text',
                  admin: { width: '33%', placeholder: '#open_contact_popuo, .book-demo-btn' },
                },
              ],
            },
            {
              name: 'exclude',
              label: 'Never opens by itself on',
              type: 'textarea',
              admin: { description: 'One address per line. /careers/ = that page; /events-and-webinars/* = every page under it.' },
            },
          ],
        },
      ],
    },
  ],
}
