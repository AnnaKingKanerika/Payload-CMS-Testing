import type { FieldHook } from 'payload'

import { elementorLayoutField } from '../elementor/blocks'
import { createContentType } from './createContentType'
import { image } from '../fields/shared'
import { urlField } from '../fields/url'
import { hasWebinarStatus, whenFilled } from '../lib/admin/locationRules'

const upcomingHelp = "Add Image Here if It's a Upcoming Webinar"

/** "Show as a popup slide" turns itself off when the webinar is saved without the On-Going status. */
const offUnlessOnGoing: FieldHook = async ({ value, data, originalDoc, req }) => {
  if (!value) return value
  const ids = ((data?.webinarStatus ?? originalDoc?.webinarStatus ?? []) as unknown[])
    .map((s) => (s && typeof s === 'object' ? (s as { id: number }).id : s))
    .filter((id): id is number => typeof id === 'number' || typeof id === 'string')
  if (!ids.length) return false
  const { totalDocs } = await req.payload.count({
    collection: 'webinar-statuses',
    where: { and: [{ id: { in: ids } }, { slug: { equals: 'on-going' } }] },
    req,
  })
  return totalDocs > 0
}

const microsoftURL = urlField('microsoft_webinar_url', 'Microsoft Webinar Url')

/**
 * WordPress: webinars (URL /events-and-webinars/{slug}/), ACF group "Webinar Fields".
 *
 * Edit screen, top to bottom: title, Webinar Details (date, time, links), the Content (the whole
 * text of the page, ACF Intro Text and Learn Pointers included), the listing carousel images, and
 * Speakers last. The page banner is the Featured Image.
 *
 * Webinars built in Elementor as landing pages of their own (the "in a Day" workshops, FabCon...)
 * keep that layout: their Content holds the Elementor layout blocks and the sidebar's "Elementor
 * layout" its CSS, as on migrated Pages; the page then shows that layout instead of the webinar one.
 */
export const Webinars = createContentType({
  slug: 'webinars',
  singular: 'Webinar',
  plural: 'Webinars',
  wpType: 'webinars',
  urlPrefix: '/events-and-webinars',
  taxonomies: ['webinar-statuses', 'domains', 'industries', 'services', 'tags', 'categories'],
  sidebarFields: [elementorLayoutField],
  // A slide of the site popup (Reuse Templates → Popups, src/app/(frontend)/next/popups): right
  // under Webinar Status, shown only when On-Going is ticked.
  afterTaxonomy: {
    webinarStatus: [
      {
        type: 'collapsible',
        label: 'Popup Slide',
        admin: {
          position: 'sidebar',
          initCollapsed: false,
          className: 'kc-panel',
          condition: hasWebinarStatus('on-going'),
          description: 'A slide of the "Booking and Registration" popup (Reuse Templates → Popups). Phones show the Featured Image as its banner.',
        },
        fields: [
          {
            name: 'popup_show',
            label: 'Show as a popup slide',
            type: 'checkbox',
            defaultValue: false,
            admin: {
              description: 'Can be turned on once the Desktop banner below is added. Turns itself off when On-Going is unticked (as for On-Demand).',
              components: { Field: '/components/admin/SwitchField#SwitchField' },
              custom: { requires: 'popup_banner' },
            },
            hooks: { beforeChange: [offUnlessOnGoing] },
            validate: (v: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
              !v || siblingData?.popup_banner ? true : 'Add the Desktop banner first.',
          },
          { ...image('popup_banner', 'Desktop banner'), admin: { description: 'Tall image, left of the form (as 695 × 1024).' } },
          {
            name: 'popup_order',
            label: 'Slide order',
            type: 'number',
            defaultValue: 2,
            admin: { description: 'Lower shows first. The booking slide is 1 (Reuse Templates → Popups → Booking): 0 shows this webinar before it.' },
          },
          {
            name: 'popup_heading',
            label: 'Heading',
            type: 'text',
            admin: { description: 'Empty: the webinar title. Not shown on phones.' },
          },
        ],
      },
    ],
  },
  topBoxes: [
    {
      label: 'Webinar Details',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'webinar_date',
              label: 'Webinar Date',
              type: 'date',
              admin: { width: '25%', date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } },
            },
            {
              name: 'start_time',
              label: 'Start Time',
              type: 'date',
              admin: { width: '25%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
            },
            {
              name: 'end_time',
              label: 'End Time',
              type: 'date',
              admin: { width: '25%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
            },
            {
              // ACF: default EST, shown when Start Time is set.
              name: 'time_zone',
              label: 'Time Zone',
              type: 'text',
              defaultValue: 'EST',
              admin: { width: '25%', condition: whenFilled('start_time') },
            },
          ],
        },
        {
          // Only for Microsoft webinars: shown when the "Microsoft" Webinar Status is ticked.
          ...microsoftURL,
          admin: {
            ...microsoftURL.admin,
            condition: hasWebinarStatus('microsoft'),
            description: 'Shown because "Microsoft" is ticked under Webinar Status.',
          },
        },
        {
          type: 'row',
          fields: [
            {
              ...urlField('webinar_video', 'On Demand Webinar Video'),
              admin: { width: '60%', description: 'Opens in a new tab after the "Watch Now" form.' },
            },
            {
              name: 'countdown',
              label: 'Countdown',
              type: 'date',
              admin: { width: '40%', date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm:ss' } },
            },
          ],
        },
        {
          // More sessions of the same webinar. The forms offer every date (the first one chosen
          // already); "Watch Now" opens the video of the chosen date (registerChoices.ts).
          name: 'more_dates',
          label: 'More Webinar Dates',
          type: 'array',
          labels: { singular: 'Webinar Date', plural: 'More Webinar Dates' },
          admin: {
            initCollapsed: false,
            description: 'Another day or time of this webinar. The Register and Watch Now forms list every date; the first is chosen already. Watch Now opens the video of the chosen date (empty: the video above).',
          },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'webinar_date',
                  label: 'Webinar Date',
                  type: 'date',
                  required: true,
                  admin: { width: '25%', date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } },
                },
                {
                  name: 'start_time',
                  label: 'Start Time',
                  type: 'date',
                  admin: { width: '25%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
                },
                {
                  name: 'end_time',
                  label: 'End Time',
                  type: 'date',
                  admin: { width: '25%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
                },
                {
                  name: 'time_zone',
                  label: 'Time Zone',
                  type: 'text',
                  admin: { width: '25%', placeholder: 'As above' },
                },
              ],
            },
            urlField('webinar_video', 'On Demand Webinar Video'),
          ],
        },
      ],
    },
  ],
  metaBoxes: [
    {
      label: 'Listing Carousel Images',
      description: 'Upcoming webinars: the slides of the carousel on the Events & Webinars page. The webinar page itself uses the Featured Image as its banner.',
      fields: [
        {
          type: 'row',
          fields: [
            { ...image('carousel_image', 'Carousel Image'), admin: { width: '50%', description: upcomingHelp } },
            { ...image('carousel_image_mobile', 'Carousel Image Mobile'), admin: { width: '50%', description: upcomingHelp } },
          ],
        },
      ],
    },
    {
      label: 'Speakers',
      fields: [
        {
          // Copy-to-clipboard shortcode (src/components/admin/Shortcode): placed in the Content, the
          // speakers show there instead of at the end of the page.
          name: 'speakersShortcode',
          type: 'ui',
          admin: {
            components: {
              Field: {
                path: '/components/admin/Shortcode#Shortcode',
                clientProps: {
                  code: '[webinar_speakers]',
                  help: 'The speakers show at the end of the page. To show them somewhere else, copy this shortcode into the Content, on a line of its own.',
                },
              },
            },
          },
        },
        {
          name: 'speakers_heading',
          label: 'Speakers heading',
          type: 'text',
          admin: { placeholder: 'Speakers' },
        },
        {
          name: 'speakers',
          label: 'Speakers',
          type: 'array',
          labels: { singular: 'Speaker', plural: 'Speakers' },
          admin: {
            initCollapsed: true,
            description: 'Shown at the end of the page, after the Content.',
            components: { RowLabel: '/components/admin/RowLabel#RowLabel' },
          },
          fields: [
            {
              type: 'row',
              fields: [
                { ...image('photo', 'Photo'), admin: { width: '34%' } },
                { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '33%' } },
                { name: 'role', label: 'Role', type: 'text', admin: { width: '33%', placeholder: 'Director – Digital Transformation at Kanerika' } },
              ],
            },
            { name: 'bio', label: 'About', type: 'textarea' },
          ],
        },
      ],
    },
  ],
})
