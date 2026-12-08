import type { Field, Tab } from 'payload'

/**
 * Listing page layouts besides the standard grid (Reuse Templates > Listing page > Layout), one per
 * Elementor archive template of kanerika.com that is not a filtered card grid:
 * - events:   Events & Webinars: banner carousel of upcoming webinars, then tabs (Upcoming, On Demand,
 *             In Person) with webinar cards grouped by Webinar Status.
 * - glossary: Glossary: banner, A–Z letter bar and one collapsible list of terms per letter.
 * - sidebar:  Knowledge Hub (and other archives): two-column cards with a Tags / Categories sidebar.
 * - videos:   Videos ("Video Hub"): banner, then one tab per YouTube feed (Tools → YouTube Playlists).
 */
export const LISTING_LAYOUTS = [
  { label: 'Card grid (filters, numbered pages)', value: 'grid' },
  { label: 'Events & Webinars (carousel and tabs)', value: 'events' },
  { label: 'Glossary (A–Z list)', value: 'glossary' },
  { label: 'Cards with sidebar (tags and categories)', value: 'sidebar' },
  { label: 'Video tabs (YouTube feeds)', value: 'videos' },
] as const

const rowLabel = { RowLabel: '/components/admin/RowLabel#RowLabel' }
const isLayout =
  (...layouts: string[]) =>
  (data: Record<string, unknown> | undefined) =>
    layouts.includes(String((data?.listing as { layout?: string } | undefined)?.layout ?? 'grid'))

export const listingLayoutField: Field = {
  name: 'layout',
  label: 'Layout',
  type: 'select',
  defaultValue: 'grid',
  options: [...LISTING_LAYOUTS],
  admin: { description: 'The page design. Its own settings are in the "Layout options" tab.' },
}

const statuses = (name: string, label: string, description?: string): Field => ({
  name,
  label,
  type: 'relationship',
  relationTo: 'webinar-statuses',
  hasMany: true,
  admin: { width: '50%', ...(description ? { description } : {}) },
})

/** Webinar groups: which webinars a tab shows, by Webinar Status. */
const eventsFields: Field[] = [
  {
    name: 'carousel',
    label: 'Banner carousel',
    type: 'group',
    admin: { description: 'Wide banners of webinars (their "Carousel Image"), above the tabs. Webinars without that image are skipped.' },
    fields: [
      { name: 'show', label: 'Show the carousel', type: 'checkbox', defaultValue: true },
      {
        type: 'row',
        fields: [
          statuses('include', 'Webinars with any of these statuses', 'Empty: all webinars.'),
          statuses('exclude', 'Except webinars with any of these statuses'),
        ],
      },
      { name: 'autoplay', label: 'Next slide after (seconds)', type: 'number', defaultValue: 5, min: 0, max: 30, admin: { description: '0: no autoplay.' } },
    ],
  },
  {
    name: 'tabs',
    label: 'Tabs',
    type: 'array',
    dbName: 'rt_ev_tabs',
    labels: { singular: 'Tab', plural: 'Tabs' },
    admin: { initCollapsed: true, components: rowLabel, description: 'The first tab is open when the page loads.' },
    fields: [
      { name: 'label', label: 'Tab name', type: 'text', required: true },
      {
        name: 'groups',
        label: 'Webinar groups',
        type: 'array',
        dbName: 'rt_ev_groups',
        labels: { singular: 'Group', plural: 'Groups' },
        admin: { initCollapsed: true, components: rowLabel },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'heading', label: 'Heading above the cards', type: 'text', admin: { width: '50%', description: 'For example "Webinars". Empty: none.' } },
              { name: 'perPage', label: 'Cards before "View More"', type: 'number', defaultValue: 9, min: 1, max: 60, admin: { width: '25%' } },
              { name: 'soonestFirst', label: 'Soonest date first', type: 'checkbox', defaultValue: false, admin: { width: '25%', description: 'Off: newest first.' } },
            ],
          },
          {
            type: 'row',
            fields: [statuses('include', 'Webinars with any of these statuses'), statuses('exclude', 'Except webinars with any of these statuses')],
          },
        ],
      },
    ],
  },
]

const glossaryFields: Field[] = [
  {
    name: 'terms',
    label: 'Terms',
    type: 'array',
    dbName: 'rt_gl_terms',
    labels: { singular: 'Term', plural: 'Terms' },
    admin: {
      initCollapsed: true,
      components: rowLabel,
      description: 'Listed under their first letter, in this order. Empty: the posts of this category, A–Z.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'title', label: 'Term', type: 'text', required: true, admin: { width: '45%' } },
          { name: 'url', label: 'Link', type: 'text', required: true, admin: { width: '55%', placeholder: '/glossary/…/' } },
        ],
      },
    ],
  },
]

const sidebarFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'tagsHeading', label: 'Tags heading', type: 'text', defaultValue: 'Tags', admin: { width: '50%' } },
      { name: 'categoriesHeading', label: 'Categories heading', type: 'text', defaultValue: 'Categories', admin: { width: '50%' } },
    ],
  },
  {
    name: 'tags',
    label: 'Tags in the sidebar',
    type: 'relationship',
    relationTo: 'tags',
    hasMany: true,
    admin: { description: 'In this order. Empty: no tags.' },
  },
  {
    name: 'categories',
    label: 'Categories in the sidebar',
    type: 'relationship',
    relationTo: 'categories',
    hasMany: true,
    admin: { description: 'In this order. Empty: no categories. Hidden on phones, as on kanerika.com.' },
  },
  { name: 'readMoreLabel', label: 'Card link text', type: 'text', defaultValue: 'Read More' },
]

const videoTabsFields: Field[] = [
  {
    name: 'tabs',
    label: 'Tabs',
    type: 'array',
    dbName: 'rt_vid_tabs',
    labels: { singular: 'Tab', plural: 'Tabs' },
    admin: {
      initCollapsed: true,
      components: rowLabel,
      description: 'One YouTube feed per tab, in this order; the first is open when the page loads. Feeds are set up in Tools → YouTube Playlists.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Tab name', type: 'text', required: true, admin: { width: '40%' } },
          { name: 'feed', label: 'YouTube feed', type: 'relationship', relationTo: 'youtube-feeds', required: true, admin: { width: '60%' } },
        ],
      },
    ],
  },
]

/** "Layout options" tab of a Listing page: the settings of the chosen non-grid layout. */
export const listingLayoutTab: Tab = {
  label: 'Layout options',
  description: 'Settings for the Events & Webinars, Glossary, Cards with sidebar and Video tabs layouts.',
  fields: [
    { name: 'events', label: 'Events & Webinars', type: 'group', admin: { condition: isLayout('events') }, fields: eventsFields },
    { name: 'glossary', label: 'Glossary', type: 'group', admin: { condition: isLayout('glossary') }, fields: glossaryFields },
    { name: 'sidebar', label: 'Cards with sidebar', type: 'group', admin: { condition: isLayout('sidebar') }, fields: sidebarFields },
    { name: 'videoTabs', label: 'Video tabs', type: 'group', admin: { condition: isLayout('videos') }, fields: videoTabsFields },
  ],
}
