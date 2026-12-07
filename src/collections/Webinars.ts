import { elementorLayoutField } from '../elementor/blocks'
import { createContentType } from './createContentType'
import { image } from '../fields/shared'
import { urlField } from '../fields/url'
import { hasWebinarStatus, whenFilled } from '../lib/admin/locationRules'

const upcomingHelp = "Add Image Here if It's a Upcoming Webinar"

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
 * Webinars' editor does not offer those blocks (too heavy to open: see createContentType.ts), so
 * those webinars show on the site but cannot be saved from the admin for now.
 */
export const Webinars = createContentType({
  slug: 'webinars',
  singular: 'Webinar',
  plural: 'Webinars',
  wpType: 'webinars',
  urlPrefix: '/events-and-webinars',
  taxonomies: ['webinar-statuses', 'domains', 'industries', 'services', 'tags', 'categories'],
  sidebarFields: [elementorLayoutField],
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
