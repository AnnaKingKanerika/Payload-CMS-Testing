import { createContentType } from './createContentType'
import { image, wysiwyg } from '../fields/shared'
import { urlField } from '../fields/url'
import { whenFilled } from '../lib/admin/locationRules'

const upcomingHelp = "Add Image Here if It's a Upcoming Webinar"

const microsoftURL = urlField('microsoft_webinar_url', 'Microsoft Webinar Url')

/**
 * WordPress: webinars (URL /events-and-webinars/{slug}/). ACF group "Webinar Fields", 13 fields,
 * with the ACF help texts, defaults and conditional logic.
 */
export const Webinars = createContentType({
  slug: 'webinars',
  singular: 'Webinar',
  plural: 'Webinars',
  wpType: 'webinars',
  urlPrefix: '/events-and-webinars',
  taxonomies: ['webinar-statuses', 'domains', 'industries', 'services', 'tags', 'categories'],
  metaBoxes: [
    {
      label: 'Webinar Fields',
      fields: [
        {
          type: 'row',
          fields: [
            { ...image('carousel_image', 'Carousel Image'), admin: { width: '50%', description: upcomingHelp } },
            { ...image('carousel_image_mobile', 'Carousel Image Mobile'), admin: { width: '50%', description: upcomingHelp } },
          ],
        },
        {
          name: 'webinar_date',
          label: 'Webinar Date',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } },
        },
        {
          // ACF: shown when Webinar Date is set.
          ...microsoftURL,
          admin: { ...microsoftURL.admin, condition: whenFilled('webinar_date'), placeholder: 'Only for Microsoft Webinars' },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'start_time',
              label: 'Start Time',
              type: 'date',
              admin: { width: '33%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
            },
            {
              name: 'end_time',
              label: 'End Time',
              type: 'date',
              admin: { width: '33%', date: { pickerAppearance: 'timeOnly', displayFormat: 'h:mm a' } },
            },
            {
              // ACF: default EST, shown when Start Time is set.
              name: 'time_zone',
              label: 'Time Zone',
              type: 'text',
              defaultValue: 'EST',
              admin: { width: '34%', condition: whenFilled('start_time') },
            },
          ],
        },
        {
          name: 'countdown',
          label: 'Countdown',
          type: 'date',
          admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm:ss' } },
        },
        wysiwyg('intro_text', 'Intro Text'),
        image('speaker_photo', 'Speaker Photo'),
        wysiwyg('speaker_title', 'Speaker Info'),
        wysiwyg('learn_pointers', 'Learn Pointers'),
        urlField('webinar_video', 'On Demand Webinar Video'),
      ],
    },
  ],
})
