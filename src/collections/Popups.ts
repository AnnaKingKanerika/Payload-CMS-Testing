import type { CollectionConfig, Condition, Field } from 'payload'

import { editorsOnly } from '../access'
import { slug } from '../fields/shared'
import { USER_ROLES } from './Users'

type Sibling = Record<string, unknown> | undefined
const whenOn: Condition = (_data, sib: Sibling) => Boolean(sib?.on)

/**
 * One Elementor-style line: an on / off switch, with its settings beside it while it is on
 * (a group, so its columns read e.g. on_scroll_on, on_scroll_percent).
 */
function toggle(name: string, label: string, description: string, settings: Field[] = []): Field {
  return {
    name,
    type: 'group',
    label: false,
    admin: { hideGutter: true, className: 'kc-pop-rule' },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'on',
            label,
            type: 'checkbox',
            defaultValue: false,
            admin: { width: settings.length ? '40%' : '100%', description, components: { Field: '/components/admin/SwitchField#SwitchField' } },
          },
          ...settings.map((f) => ({ ...f, admin: { condition: whenOn, ...('admin' in f ? f.admin : {}) } }) as Field),
        ],
      },
    ],
  }
}

/** Elementor → Popup → Triggers. Any one that is on opens it. */
const TRIGGERS: Field[] = [
  toggle('on_load', 'On page load', 'After the page has been open for the set time.', [
    { name: 'delay', label: 'After (seconds)', type: 'number', min: 0, defaultValue: 8, admin: { width: '25%' } },
  ]),
  toggle('on_scroll', 'On scroll', 'When the visitor scrolls down past the set part of the page, or scrolls back up.', [
    {
      name: 'direction',
      type: 'select',
      defaultValue: 'down',
      options: [
        { label: 'Down', value: 'down' },
        { label: 'Up', value: 'up' },
      ],
      admin: { width: '25%' },
    },
    {
      name: 'percent',
      label: 'Within (% of the page)',
      type: 'number',
      min: 1,
      max: 100,
      defaultValue: 50,
      admin: { width: '25%', condition: (_d, sib: Sibling) => Boolean(sib?.on) && sib?.direction !== 'up' },
    },
  ]),
  toggle('on_scroll_to', 'On scroll to element', 'When this element comes into view.', [
    { name: 'selector', label: 'Element (CSS selector)', type: 'text', admin: { width: '50%', placeholder: '#pricing, .faq-section' } },
  ]),
  toggle('on_click', 'On click', 'After this many clicks anywhere on the page.', [
    { name: 'clicks', label: 'Clicks', type: 'number', min: 1, defaultValue: 1, admin: { width: '25%' } },
  ]),
  toggle('on_inactivity', 'After inactivity', 'When the visitor has not moved, scrolled, clicked or typed for this long.', [
    { name: 'seconds', label: 'Seconds', type: 'number', min: 1, defaultValue: 30, admin: { width: '25%' } },
  ]),
  toggle('on_exit', 'On page exit intent', 'When the pointer leaves the top of the window, toward the tabs or address bar (desktops; phones have no pointer).'),
  toggle('on_adblock', 'AdBlock detection', 'When the visitor’s browser blocks ads.'),
  {
    type: 'row',
    fields: [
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
        admin: { width: '50%' },
      },
      {
        name: 'selector',
        label: 'Also opens on clicks on (CSS selector)',
        type: 'text',
        admin: { width: '50%', placeholder: '#open_contact_popuo, .book-demo-btn', description: 'Always, whatever the rules.' },
      },
    ],
  },
]

/** Elementor → Popup → Conditions. */
const CONDITIONS: Field[] = [
  {
    name: 'include',
    label: 'Opens by itself only on',
    type: 'textarea',
    admin: { description: 'Empty: every page. One address per line. /careers/ = that page; /services/* = every page under it.' },
  },
  {
    name: 'exclude',
    label: 'Never opens by itself on',
    type: 'textarea',
    admin: { description: 'One address per line. /careers/ = that page; /events-and-webinars/* = every page under it.' },
  },
]

const many = (name: string, label: string, options: { label: string; value: string }[], width = '50%'): Field => ({
  name,
  label,
  type: 'select',
  hasMany: true,
  options,
  admin: { width },
})

/** Elementor → Popup → Advanced Rules. All that are on must be met. */
const RULES: Field[] = [
  toggle('after_views', 'Show after X page views', 'Counted over all the visitor’s visits.', [
    { name: 'views', label: 'Page views', type: 'number', min: 1, defaultValue: 3, admin: { width: '25%' } },
  ]),
  toggle('after_sessions', 'Show after X sessions', 'From the visitor’s X-th visit on (a visit ends when the browser is closed).', [
    { name: 'sessions', label: 'Visits', type: 'number', min: 1, defaultValue: 2, admin: { width: '25%' } },
  ]),
  toggle('up_to', 'Show up to X times', 'Opens by itself at most this many times for each visitor, ever.', [
    { name: 'times', label: 'Times', type: 'number', min: 1, defaultValue: 3, admin: { width: '25%' } },
  ]),
  toggle('from_url', 'When arriving from specific URL', 'The page the visitor came from contains one of these.', [
    { name: 'urls', label: 'Address contains (one per line)', type: 'textarea', admin: { width: '50%', placeholder: 'linkedin.com\nutm_source=newsletter' } },
  ]),
  toggle('arriving_from', 'Show when arriving from', 'Where the visitor came from.', [
    many('sources', 'Sources', [
      { label: 'Search engines', value: 'search' },
      { label: 'External links', value: 'external' },
      { label: 'Internal links', value: 'internal' },
    ]),
  ]),
  toggle('hide_logged_in', 'Hide for logged in users', 'Logged-in CMS users never get it by itself (they can still open it from its links).', [
    {
      name: 'who',
      type: 'select',
      defaultValue: 'all',
      options: [
        { label: 'All users', value: 'all' },
        { label: 'Custom', value: 'custom' },
      ],
      admin: { width: '22%' },
    },
    { ...many('roles', 'Roles', USER_ROLES, '30%'), admin: { width: '30%', condition: (_d, sib: Sibling) => Boolean(sib?.on) && sib?.who === 'custom' } } as Field,
  ]),
  toggle('devices', 'Show on devices', 'Phones up to 767px wide, tablets up to 1024px.', [
    many('list', 'Devices', [
      { label: 'Desktop', value: 'desktop' },
      { label: 'Tablet', value: 'tablet' },
      { label: 'Mobile', value: 'mobile' },
    ]),
  ]),
  toggle('browsers', 'Show on browsers', '', [
    many('list', 'Browsers', [
      { label: 'Chrome', value: 'chrome' },
      { label: 'Edge', value: 'edge' },
      { label: 'Firefox', value: 'firefox' },
      { label: 'Safari', value: 'safari' },
      { label: 'Opera', value: 'opera' },
      { label: 'Other', value: 'other' },
    ]),
  ]),
  toggle('schedule', 'Schedule date and time', 'Only between these times (in your own time zone). Either can be empty.', [
    { name: 'start', label: 'From', type: 'date', admin: { width: '25%', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'end', label: 'Until', type: 'date', admin: { width: '25%', date: { pickerAppearance: 'dayAndTime' } } },
  ]),
]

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
        { label: 'Triggers', description: 'What opens it by itself. Any switched-on trigger opens it (the first one to happen).', fields: TRIGGERS },
        { label: 'Conditions', fields: CONDITIONS },
        { label: 'Advanced rules', description: 'All switched-on rules must be met before it opens by itself. Links to #popup-<slug> and the click selector always open it.', fields: RULES },
      ],
    },
  ],
}
