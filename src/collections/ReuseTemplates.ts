import { reusableBlockEditor } from '../lexical/editor'
import type { Block, CollectionAfterChangeHook, CollectionConfig, Field } from 'payload'

import { editorsOnly, publishedOrLoggedIn } from '../access'
import { absolutePreviewURL } from './createContentType'
import { elementorLayoutField } from '../elementor/blocks'
import { listingLayoutField, listingLayoutTab } from './listingLayouts'
import { sectionBlocks } from '../sections/blocks'

/**
 * Reuse Templates ("@reuseTemplates"): site parts built once and shown on every page, such as the
 * header and footer (replicated from the Elementor templates on kanerika.com). Editing and
 * publishing a template updates every page on the next load. One template per type is marked
 * "Use on all pages"; the website renders that one (src/app/(frontend)/layout.tsx).
 */

export const REUSE_TEMPLATES_SLUG = 'reuse-templates'

export const TEMPLATE_TYPES = [
  { label: 'Header', value: 'header' },
  { label: 'Footer', value: 'footer' },
  { label: 'Listing page', value: 'listing' },
  { label: 'Post page', value: 'single' },
  { label: 'Reusable block', value: 'block' },
] as const

const isType = (type: string) => (_: unknown, siblingData: Record<string, unknown>) => siblingData?.templateType === type

/**
 * The page sections, with tables of their own ("rt_…"). A section with a short dbName (blocks.ts)
 * is one table shared by name, tied to pages; Reuse Templates need theirs. Short names also keep
 * nested names (e.g. the hero's slide images) under Postgres's 63 characters.
 */
const SHORT: Record<string, string> = { heroSlider: 'hero', logoStrip: 'logos', contactSection: 'contact' }
const templateSections: Block[] = sectionBlocks.map((b) => ({
  ...b,
  // The header shows the section type; no "Untitled" name box.
  admin: { ...b.admin, disableBlockName: true },
  dbName: `rt_${typeof b.dbName === 'string' ? b.dbName : (SHORT[b.slug] ?? b.slug.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`))}`,
}))

/** Rows of an array or blocks field: the form state gives a count while editing, saved data an array. */
const rowCount = (v: unknown): number => (Array.isArray(v) ? v.length : typeof v === 'number' ? v : 0)

/** A rich text value with something in it (not just an empty paragraph). */
const hasContent = (v: unknown): boolean => {
  const kids = (v as { root?: { children?: { type?: string; children?: unknown[] }[] } } | null)?.root?.children ?? []
  return kids.some((k) => k.type !== 'paragraph' || (k.children?.length ?? 0) > 0)
}

const rowLabel = { RowLabel: '/components/admin/RowLabel#RowLabel' }

const link = (name: string, label: string, opts: { required?: boolean } = {}): Field => ({
  name,
  label,
  type: 'group',
  admin: { hideGutter: true },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', label: 'Text', type: 'text', required: opts.required, admin: { width: '50%' } },
        { name: 'url', label: 'Link', type: 'text', required: opts.required, admin: { width: '50%', placeholder: '/contact-us/' } },
      ],
    },
  ],
})

const linkList = (name: string, label: string, singular = 'Link'): Field => ({
  name,
  label,
  type: 'array',
  labels: { singular, plural: label },
  admin: { initCollapsed: true, components: rowLabel },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', label: 'Text', type: 'text', required: true, admin: { width: '50%' } },
        { name: 'url', label: 'Link', type: 'text', required: true, admin: { width: '50%' } },
      ],
    },
  ],
})

const headerFields: Field[] = [
  {
    name: 'logo',
    label: 'Logo',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Leave empty to use the Kanerika logo (public/brand/kanerika-logo.svg).' },
  },
  {
    name: 'menu',
    label: 'Menu',
    type: 'array',
    labels: { singular: 'Menu item', plural: 'Menu items' },
    admin: {
      initCollapsed: true,
      components: rowLabel,
      description: 'Top-level items. Items with tabs open a mega menu on click: tabs on the left, cards on the right.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Label', type: 'text', required: true, admin: { width: '50%' } },
          { name: 'url', label: 'Link (optional)', type: 'text', admin: { width: '50%', description: 'For items without a mega menu, e.g. Home.' } },
        ],
      },
      {
        name: 'groups',
        label: 'Mega menu tabs',
        type: 'array',
        labels: { singular: 'Tab', plural: 'Tabs' },
        admin: {
          initCollapsed: true,
          components: rowLabel,
          description: 'One tab shows its cards without the tab list (like Industries).',
        },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'tabLabel', label: 'Tab title', type: 'text', admin: { width: '50%', description: 'Left list. Empty = heading.' } },
              {
                name: 'tabUrl',
                label: 'Tab opens a page (optional)',
                type: 'text',
                admin: { width: '50%', description: 'The tab becomes a link instead of showing cards.' },
              },
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'heading', label: 'Heading', type: 'text', admin: { width: '40%' } },
              { name: 'subheading', label: 'Subheading', type: 'text', admin: { width: '40%' } },
              {
                name: 'columns',
                label: 'Cards per row',
                type: 'select',
                defaultValue: '2',
                options: [
                  { label: '1', value: '1' },
                  { label: '2', value: '2' },
                  { label: '3', value: '3' },
                ],
                admin: { width: '20%' },
              },
            ],
          },
          {
            name: 'intro',
            label: 'Intro row (optional)',
            type: 'group',
            admin: { description: 'Shown above the cards with a divider, e.g. the FLIP logo, tagline and "Explore FLIP".' },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'icon', label: 'Icon', type: 'upload', relationTo: 'media', admin: { width: '25%' } },
                  { name: 'text', label: 'Text', type: 'text', admin: { width: '35%' } },
                  { name: 'buttonLabel', label: 'Button text', type: 'text', admin: { width: '20%' } },
                  { name: 'buttonUrl', label: 'Button link', type: 'text', admin: { width: '20%' } },
                ],
              },
            ],
          },
          {
            name: 'items',
            label: 'Cards',
            type: 'array',
            labels: { singular: 'Card', plural: 'Cards' },
            admin: { initCollapsed: true, components: rowLabel },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'label', label: 'Title', type: 'text', required: true, admin: { width: '40%' } },
                  { name: 'url', label: 'Link', type: 'text', required: true, admin: { width: '60%' } },
                ],
              },
              {
                type: 'row',
                fields: [
                  { name: 'description', label: 'Short description', type: 'text', admin: { width: '70%' } },
                  { name: 'icon', label: 'Icon', type: 'upload', relationTo: 'media', admin: { width: '30%' } },
                ],
              },
            ],
          },
          linkList('links', 'Buttons under the cards', 'Button'),
        ],
      },
      {
        name: 'promo',
        label: 'Upcoming webinar card (optional)',
        type: 'group',
        admin: {
          description:
            'Shown under the tab list of this mega menu when Title is filled. The card updates itself: it shows the published webinar ticked "On-Going" and "Webinar" with the closest Webinar Date (today or later). Title, Link and Image below are used only when there is no such webinar.',
        },
        fields: [
          { name: 'title', label: 'Title', type: 'text' },
          {
            type: 'row',
            fields: [
              { name: 'url', label: 'Link', type: 'text', admin: { width: '50%' } },
              { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Register Now', admin: { width: '50%' } },
            ],
          },
          { name: 'image', label: 'Image', type: 'upload', relationTo: 'media' },
        ],
      },
    ],
  },
  link('cta', 'Header button'),
  {
    name: 'call',
    label: 'Call box',
    type: 'group',
    admin: { description: 'Next to the header button: "CALL/TEXT US NOW" and the number.' },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'title', label: 'Small title', type: 'text', defaultValue: 'call/text us now', admin: { width: '34%' } },
          { name: 'display', label: 'Number (shown)', type: 'text', admin: { width: '33%', placeholder: '+1 (855) 6-KANERI' } },
          { name: 'number', label: 'Number (dialled)', type: 'text', admin: { width: '33%', placeholder: '+1 855-652-6374' } },
        ],
      },
    ],
  },
  {
    name: 'search',
    label: 'Search panel',
    type: 'group',
    admin: { description: 'Opened by the search icon in the header.' },
    fields: [
      { name: 'placeholder', label: 'Placeholder', type: 'text', defaultValue: 'Search...' },
      linkList('quickLinks', 'Quick links'),
    ],
  },
  linkList('mobileButtons', 'Mobile menu buttons', 'Button'),
  {
    // Kept for older saved data; replaced by "Call box", "Search panel" and "Mobile menu buttons".
    name: 'mobile',
    label: 'Mobile menu extras',
    type: 'group',
    admin: { hidden: true },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'phoneLabel', label: 'Phone (shown)', type: 'text', admin: { width: '50%', placeholder: '+1 (855) 6-KANERI' } },
          { name: 'phoneNumber', label: 'Phone (dialled)', type: 'text', admin: { width: '50%', placeholder: '+18556526374' } },
        ],
      },
      linkList('quickLinks', 'Quick links'),
      {
        name: 'promo',
        label: 'Promo',
        type: 'group',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'title', label: 'Title', type: 'text', admin: { width: '50%' } },
              { name: 'url', label: 'Link', type: 'text', admin: { width: '30%' } },
              { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Register Now', admin: { width: '20%' } },
            ],
          },
        ],
      },
    ],
  },
]

const footerFields: Field[] = [
  {
    name: 'logo',
    label: 'Logo',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Leave empty to use the white Kanerika logo (public/brand/kanerika-logo-white.svg).' },
  },
  { name: 'about', label: 'About text', type: 'textarea' },
  {
    name: 'newsletter',
    label: 'Newsletter',
    type: 'group',
    admin: { description: 'The form appears only when "Form action URL" is set (the service that stores sign-ups).' },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'heading', label: 'Heading', type: 'text', admin: { width: '34%' } },
          { name: 'placeholder', label: 'Email placeholder', type: 'text', admin: { width: '33%' } },
          { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Subscribe', admin: { width: '33%' } },
        ],
      },
      { name: 'formAction', label: 'Form action URL', type: 'text' },
    ],
  },
  {
    name: 'socialLinks',
    label: 'Social links',
    type: 'array',
    labels: { singular: 'Social link', plural: 'Social links' },
    admin: { initCollapsed: true, components: rowLabel },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'platform',
            label: 'Platform',
            type: 'select',
            required: true,
            options: ['linkedin', 'x', 'youtube', 'instagram', 'facebook'].map((v) => ({
              label: v === 'x' ? 'X (Twitter)' : v.charAt(0).toUpperCase() + v.slice(1),
              value: v,
            })),
            admin: { width: '30%' },
          },
          { name: 'url', label: 'Link', type: 'text', required: true, admin: { width: '70%' } },
        ],
      },
    ],
  },
  {
    name: 'columns',
    label: 'Link columns',
    type: 'array',
    labels: { singular: 'Column', plural: 'Columns' },
    admin: { initCollapsed: true, components: rowLabel },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'title', label: 'Title', type: 'text', required: true, admin: { width: '60%' } },
          {
            name: 'inline',
            label: 'Show as a row under the columns',
            type: 'checkbox',
            defaultValue: false,
            admin: { width: '40%', style: { alignSelf: 'flex-end' } },
          },
        ],
      },
      linkList('links', 'Links'),
    ],
  },
  {
    name: 'badges',
    label: 'Review and award badges',
    type: 'array',
    labels: { singular: 'Badge', plural: 'Badges' },
    admin: { initCollapsed: true, components: rowLabel },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Name (alt text)', type: 'text', required: true, admin: { width: '40%' } },
          { name: 'url', label: 'Link', type: 'text', admin: { width: '40%' } },
          {
            name: 'side',
            label: 'Side',
            type: 'select',
            defaultValue: 'left',
            options: [
              { label: 'Left of divider', value: 'left' },
              { label: 'Right of divider', value: 'right' },
            ],
            admin: { width: '20%' },
          },
        ],
      },
      { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', required: true },
    ],
  },
  {
    name: 'copyright',
    label: 'Copyright line',
    type: 'text',
    defaultValue: '© {year} Copyright. All rights reserved',
    admin: { description: '{year} becomes the current year.' },
  },
  linkList('legalLinks', 'Legal links'),
]

/** The Get Started form is one Reusable Container shared by every page (src/sections/GlobalContainer.tsx). */
const GET_STARTED_HELP =
  'The form is the "Get Started Form" Reusable Container (Manage > Reuse Templates > Reusable Containers): edit it there to change it on every page.'

/** The kinds of items a listing page can list ("List items from"). */
export const LISTING_SOURCES = [
  { label: 'Posts in these categories', value: 'posts' },
  { label: 'Case Studies', value: 'case-studies' },
  { label: 'Data Sheets', value: 'data-sheets' },
  { label: 'Checklists', value: 'checklists' },
  { label: 'Events & Webinars', value: 'webinars' },
  { label: 'Knowledge Hub (pillar pages)', value: 'pillar-pages' },
] as const

/** Post page layouts, one per Elementor "Single" template of kanerika.com. */
export const SINGLE_LAYOUTS = [
  { label: 'Infographic (preview image, gated full infographic)', value: 'infographic' },
  { label: 'Whitepaper (banner, article, download form beside it)', value: 'whitepaper' },
  { label: 'Blog (table of contents, article, author, related posts)', value: 'blog' },
  { label: 'Glossary (term definition)', value: 'glossary' },
  { label: 'Newsroom (press release)', value: 'newsroom' },
  { label: 'Listing blog (Elementor Single Post #94495, "top companies" lists)', value: 'listing-blog' },
] as const

/** Shows a Post page field only for the given layout(s). */
const forLayout =
  (...layouts: string[]) =>
  (data: Record<string, unknown> | undefined) =>
    layouts.includes(String((data?.single as { layout?: string } | undefined)?.layout ?? 'infographic'))

/**
 * Post page: the layout of every post in the categories it names (Elementor "Single" templates).
 * The layout gives the sections; the texts here are shared by all those posts. The post's own
 * content (title, images, links) stays on the post. URLs are not affected.
 */
const singleFields: Field[] = [
  {
    name: 'categories',
    label: 'Used for posts in these categories',
    type: 'relationship',
    relationTo: 'categories',
    hasMany: true,
    required: true,
    admin: { description: 'Every post in these categories uses this layout. Their URLs do not change.' },
  },
  { name: 'layout', label: 'Layout', type: 'select', required: true, defaultValue: 'infographic', options: [...SINGLE_LAYOUTS] },
  {
    name: 'priority',
    label: 'Priority',
    type: 'number',
    defaultValue: 0,
    admin: {
      description:
        'For posts in the categories of two Post page templates: the higher number wins (e.g. “Listing Blogs” posts are also in “Blogs”, and use the Listing blog layout).',
    },
  },
  {
    name: 'gate',
    label: 'Download form',
    type: 'group',
    admin: {
      description:
        'After the form is sent, the post’s PDF opens in a new tab. Entries are saved in Form Submissions. Infographic: the button opens the form in a popup. Whitepaper: the form sits beside the article.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'buttonLabel',
            label: 'Button text (opens the popup)',
            type: 'text',
            defaultValue: 'See Full Infographic',
            admin: { width: '34%', condition: forLayout('infographic') },
          },
          { name: 'heading', label: 'Form heading', type: 'text', defaultValue: 'Your Free Resource is Just a Click Away!', admin: { width: '41%' } },
          { name: 'submitLabel', label: 'Submit button text', type: 'text', defaultValue: 'View Infographic', admin: { width: '25%' } },
        ],
      },
      { name: 'consent', label: 'Consent checkbox text', type: 'textarea' },
      {
        name: 'businessEmailOnly',
        label: 'Business emails only',
        type: 'checkbox',
        defaultValue: true,
        // No longer a choice: every form takes work emails only (src/lib/forms/businessEmail.ts).
        // Kept (hidden) so the stored column and older saved templates stay as they are.
        admin: { hidden: true },
      },
      { name: 'formName', label: 'Form name in Form Submissions', type: 'text', defaultValue: 'Infographics Download Form' },
    ],
  },
  {
    // Blog post page (kanerika.com "blog details" 5614): the texts and links of its fixed parts.
    // Also the "Listing blog" layout (Elementor Single Post #94495): same parts, laid out differently.
    name: 'blog',
    label: 'Blog post page',
    type: 'group',
    admin: { condition: forLayout('blog', 'listing-blog') },
    fields: [
      {
        type: 'collapsible',
        label: 'Left column (table of contents, share)',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'tocTitle', label: 'Table of contents title', type: 'text', defaultValue: 'Table of Contents', admin: { width: '50%' } },
              { name: 'shareLabel', label: 'Share heading', type: 'text', defaultValue: 'Social Share', admin: { width: '50%' } },
            ],
          },
          {
            name: 'preferredSource',
            label: 'Show “Add to Preferred Sources” (Google) button',
            type: 'checkbox',
            defaultValue: true,
          },
        ],
      },
      {
        type: 'collapsible',
        label: 'Under the title',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'guestLabel', label: 'Button text', type: 'text', defaultValue: 'Submit Guest Post', admin: { width: '50%' } },
              { name: 'guestUrl', label: 'Button link', type: 'text', defaultValue: '/submit-guest-blog/', admin: { width: '50%' } },
            ],
          },
        ],
      },
      {
        type: 'collapsible',
        label: 'Author and reviewer',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'authoredBy', label: 'Author heading', type: 'text', defaultValue: 'Authored by', admin: { width: '33%' } },
              { name: 'reviewedBy', label: 'Reviewer heading', type: 'text', defaultValue: 'Reviewed by', admin: { width: '33%' } },
              { name: 'profileLabel', label: 'Profile link text', type: 'text', defaultValue: 'View Profile ⇒', admin: { width: '34%' } },
            ],
          },
        ],
      },
      {
        type: 'collapsible',
        label: 'Related resources',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'relatedHeading', label: 'Heading', type: 'text', defaultValue: 'Related resources', admin: { width: '40%' } },
              { name: 'relatedCount', label: 'Number of posts', type: 'number', defaultValue: 6, min: 2, max: 12, admin: { width: '20%' } },
              { name: 'readMoreLabel', label: 'Card link text', type: 'text', defaultValue: 'Read More', admin: { width: '40%' } },
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'viewAllLabel', label: '“View all” text', type: 'text', defaultValue: 'View all blogs', admin: { width: '50%' } },
              { name: 'viewAllUrl', label: '“View all” link', type: 'text', defaultValue: '/resources/blogs/', admin: { width: '50%' } },
            ],
          },
          {
            name: 'promo',
            label: 'Card after the posts (Write for Us)',
            type: 'group',
            fields: [
              { name: 'show', label: 'Show', type: 'checkbox', defaultValue: true },
              {
                type: 'row',
                fields: [
                  { name: 'label', label: 'Small label', type: 'text', defaultValue: 'Guest Blog Post', admin: { width: '30%' } },
                  { name: 'title', label: 'Title', type: 'text', defaultValue: 'Write for Us - Become a Guest Author at Kanerika', admin: { width: '70%' } },
                ],
              },
              {
                type: 'row',
                fields: [
                  { name: 'url', label: 'Link', type: 'text', defaultValue: '/submit-guest-blog/', admin: { width: '50%' } },
                  { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', admin: { width: '50%' } },
                ],
              },
            ],
          },
        ],
      },
      {
        name: 'contact',
        label: 'Get Started form (Let’s Transform Your Business)',
        type: 'group',
        admin: { description: GET_STARTED_HELP },
        fields: [{ name: 'show', label: 'Show', type: 'checkbox', defaultValue: true }],
      },
    ],
  },
  {
    // Glossary term page (Elementor "Glossary Single Page" 12377) and press release page
    // (Elementor "newsroom-details" 50669): the texts and links of their fixed parts.
    name: 'article',
    label: 'Glossary / Newsroom page',
    type: 'group',
    admin: { condition: forLayout('glossary', 'newsroom') },
    fields: [
      {
        type: 'collapsible',
        label: 'Banner and share links',
        admin: { condition: forLayout('glossary') },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'eyebrow', label: 'Small text above the title', type: 'text', defaultValue: 'A-Z Glossary', admin: { width: '50%' } },
              { name: 'shareLabel', label: 'Share text', type: 'text', defaultValue: 'Share this glossary', admin: { width: '50%' } },
            ],
          },
          { name: 'bannerImage', label: 'Banner background image', type: 'upload', relationTo: 'media' },
          {
            type: 'row',
            fields: [
              { name: 'backLabel', label: 'Link under the text', type: 'text', defaultValue: 'Glossary terms', admin: { width: '50%' } },
              { name: 'backUrl', label: 'Link', type: 'text', defaultValue: '/resources/glossary/', admin: { width: '50%' } },
            ],
          },
        ],
      },
      {
        name: 'related',
        label: 'Latest posts (Glossary: “Other Resources” beside the text; Newsroom: “Recent blogs” under it)',
        type: 'group',
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'heading', label: 'Heading', type: 'text', admin: { width: '40%' } },
              { name: 'count', label: 'Number of posts', type: 'number', defaultValue: 3, min: 1, max: 6, admin: { width: '20%' } },
              { name: 'readMoreLabel', label: 'Card link text', type: 'text', defaultValue: 'Read More', admin: { width: '40%' } },
            ],
          },
          { name: 'categories', label: 'Posts from these categories', type: 'relationship', relationTo: 'categories', hasMany: true },
          {
            type: 'row',
            admin: { condition: forLayout('newsroom') },
            fields: [
              { name: 'viewAllLabel', label: '“View all” text', type: 'text', defaultValue: 'View all blogs', admin: { width: '50%' } },
              { name: 'viewAllUrl', label: '“View all” link', type: 'text', defaultValue: '/blogs/', admin: { width: '50%' } },
            ],
          },
        ],
      },
      {
        name: 'newsletter',
        label: 'Newsletter box (Perspectives by Kanerika)',
        type: 'group',
        admin: { description: 'Sign-ups are saved in Form Submissions.' },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'show', label: 'Show', type: 'checkbox', defaultValue: true, admin: { width: '15%' } },
              { name: 'heading', label: 'Heading', type: 'text', defaultValue: 'Perspectives by Kanerika', admin: { width: '45%' } },
              { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Subscribe', admin: { width: '40%' } },
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'text', label: 'Text', type: 'text', defaultValue: 'Insightful and thought-provoking content delivered weekly', admin: { width: '60%' } },
              { name: 'placeholder', label: 'Email placeholder', type: 'text', defaultValue: 'Enter your email address', admin: { width: '40%' } },
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'note', label: 'Note under the button', type: 'text', defaultValue: 'Subscription implies consent to our privacy policy', admin: { width: '60%' } },
              { name: 'formName', label: 'Form name in Form Submissions', type: 'text', defaultValue: 'Newsletter (Perspectives by Kanerika)', admin: { width: '40%' } },
            ],
          },
        ],
      },
      {
        name: 'contact',
        label: 'Get Started form (Let’s Transform Your Business)',
        type: 'group',
        admin: { description: GET_STARTED_HELP },
        fields: [{ name: 'show', label: 'Show', type: 'checkbox', defaultValue: true }],
      },
    ],
  },
  {
    name: 'sidebar',
    label: 'Sidebar (latest posts)',
    type: 'group',
    admin: {
      description: 'The column beside the post (“Read Your Blogs”): the newest posts of the chosen categories.',
      condition: forLayout('infographic'),
    },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'show', label: 'Show', type: 'checkbox', defaultValue: true, admin: { width: '15%' } },
          { name: 'heading', label: 'Heading', type: 'text', defaultValue: 'Read Your Blogs', admin: { width: '35%' } },
          { name: 'count', label: 'Number of posts', type: 'number', defaultValue: 3, min: 1, max: 6, admin: { width: '20%' } },
          { name: 'buttonLabel', label: 'Card link text', type: 'text', defaultValue: 'Read More', admin: { width: '30%' } },
        ],
      },
      { name: 'categories', label: 'Posts from these categories', type: 'relationship', relationTo: 'categories', hasMany: true },
    ],
  },
  {
    // Retired: post pages do not show previous / next links. Kept (hidden) only so the database
    // columns stay as they are; nothing reads it.
    name: 'navigation',
    label: 'Previous / next links',
    type: 'group',
    admin: { hidden: true },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'show', label: 'Show', type: 'checkbox', defaultValue: true, admin: { width: '20%' } },
          { name: 'prevLabel', label: 'Previous label', type: 'text', defaultValue: 'Previous infographic', admin: { width: '40%' } },
          { name: 'nextLabel', label: 'Next label', type: 'text', defaultValue: 'Next infographic', admin: { width: '40%' } },
        ],
      },
    ],
  },
]

/** Grid card designs of the kanerika.com loop items. */
export const CARD_STYLES = [
  { label: 'Blog card (image, author and date, title)', value: 'blog' },
  { label: 'Resource card (image, title, button)', value: 'resource' },
  { label: 'Case study card (title, link, image)', value: 'case' },
  { label: 'Info card (image, date, title, Read More)', value: 'info' },
] as const

const isSource =(source: string) => (_: unknown, siblingData: Record<string, unknown>) => siblingData?.source === source

/**
 * Listing page: the page of a category such as /resources/blogs/ or /resources/case-studies/,
 * replicated from the Elementor archive templates. Every section is optional, so one template type
 * covers each category's layout: breadcrumbs, a banner, an intro line, Latest Articles, a CTA band,
 * filters (Industry buttons, Services and Business Function dropdowns) over a 3-column grid with
 * numbered pages, the video library and the "Let's Transform Your Business" form.
 */
const listingFields: Field[] = [
  {
    type: 'tabs',
    tabs: [
      {
        label: 'Page & grid',
        fields: [
          {
            name: 'categories',
            label: 'Use on these category pages',
            type: 'relationship',
            relationTo: 'categories',
            hasMany: true,
            required: true,
            admin: { description: 'For example Blogs, which is /resources/blogs/.' },
          },
          listingLayoutField,
          {
            type: 'row',
            fields: [
              { name: 'source', label: 'List items from', type: 'select', defaultValue: 'posts', options: [...LISTING_SOURCES], admin: { width: '34%' } },
              { name: 'perPage', label: 'Items per page in the grid', type: 'number', defaultValue: 6, min: 3, max: 48, admin: { width: '33%' } },
              {
                name: 'cardStyle',
                label: 'Card style',
                type: 'select',
                options: [...CARD_STYLES],
                admin: { width: '33%', description: 'Empty: Blog card for posts, Case study card for case studies.' },
              },
            ],
          },
          {
            name: 'cardButtonLabel',
            label: 'Card link text',
            type: 'text',
            defaultValue: 'Read Case Study',
            admin: {
              description: 'Resource cards: leave empty for cards without a button (as on Newsroom).',
              condition: (_, s) => s?.cardStyle === 'resource' || s?.cardStyle === 'case' || (!s?.cardStyle && s?.source === 'case-studies'),
            },
          },
          {
            name: 'gridHeading',
            label: 'Heading above the grid',
            type: 'text',
            admin: { description: 'For example "A Visual Guide to Transformative Technologies". Empty: none.' },
          },
          {
            name: 'latestHeading',
            label: 'Latest posts heading',
            type: 'text',
            defaultValue: 'Latest Articles',
            admin: { description: 'Shows the 3 newest posts above the grid. Empty hides the section.', condition: isSource('posts') },
          },
          {
            name: 'filters',
            label: 'Filters',
            type: 'group',
            admin: { description: 'Industry buttons (several can be chosen) and dropdowns above the grid.' },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'show', label: 'Show the filters', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                  { name: 'industries', label: 'Industry buttons', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                  { name: 'services', label: 'Services dropdown', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                  { name: 'domains', label: 'Business Functions dropdown', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
                ],
              },
              {
                type: 'row',
                fields: [
                  { name: 'servicesLabel', label: 'Services dropdown: first option', type: 'text', defaultValue: 'All Services', admin: { width: '50%' } },
                  { name: 'domainsLabel', label: 'Business Functions dropdown: first option', type: 'text', defaultValue: 'All Business Functions', admin: { width: '50%' } },
                ],
              },
            ],
          },
        ],
      },
      {
        label: 'Top sections',
        fields: [
          {
            name: 'banner',
            label: 'Banner',
            type: 'group',
            admin: { description: 'Rounded banner under the breadcrumbs. Empty heading hides it.' },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'eyebrow', label: 'Small text above', type: 'text', admin: { width: '30%' } },
                  { name: 'heading', label: 'Heading', type: 'text', admin: { width: '45%' } },
                  { name: 'image', label: 'Background image', type: 'upload', relationTo: 'media', admin: { width: '25%' } },
                ],
              },
              {
                type: 'row',
                fields: [
                  { name: 'buttonLabel', label: 'Button text', type: 'text', admin: { width: '30%', description: 'Empty: no button.' } },
                  { name: 'buttonUrl', label: 'Button link', type: 'text', defaultValue: '#listing-grid', admin: { width: '45%', description: '#listing-grid jumps to the grid.' } },
                  { name: 'height', label: 'Height (px)', type: 'number', min: 150, max: 700, admin: { width: '25%', description: 'Empty: 350.' } },
                ],
              },
              {
                name: 'imageMobile',
                label: 'Background image on phones',
                type: 'upload',
                relationTo: 'media',
                admin: { description: 'Empty: the background image above.' },
              },
            ],
          },
          { name: 'intro', label: 'Intro text', type: 'textarea', admin: { description: 'Centred paragraph under the banner. Empty hides it.' } },
          {
            name: 'cta',
            label: 'Blue call-to-action band',
            type: 'group',
            admin: { description: 'Empty heading hides it.' },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'heading', label: 'Heading', type: 'text', admin: { width: '50%' } },
                  { name: 'text', label: 'Text', type: 'text', admin: { width: '50%' } },
                ],
              },
              {
                type: 'row',
                fields: [
                  { name: 'buttonLabel', label: 'Button text', type: 'text', admin: { width: '50%' } },
                  { name: 'buttonUrl', label: 'Button link', type: 'text', admin: { width: '50%', placeholder: '#main-footer' } },
                ],
              },
            ],
          },
        ],
      },
      {
        label: 'Bottom sections',
        fields: [
          {
            name: 'videos',
            label: 'Video library',
            type: 'group',
            admin: { description: 'A YouTube feed, or videos listed by hand. Neither: no section.' },
            fields: [
              {
                type: 'row',
                fields: [
                  { name: 'heading', label: 'Heading', type: 'text', defaultValue: 'Our Informative Video Library', admin: { width: '50%' } },
                  { name: 'channel', label: 'Channel name', type: 'text', defaultValue: 'Kanerika Inc.', admin: { width: '50%', condition: (_, s) => !s?.feed } },
                ],
              },
              {
                name: 'feed',
                label: 'YouTube feed',
                type: 'relationship',
                relationTo: 'youtube-feeds',
                admin: { description: 'Its videos, layout and "View More" come from Tools → YouTube Playlists. Chosen: the videos below are not shown.' },
              },
              {
                name: 'items',
                label: 'Videos',
                type: 'array',
                labels: { singular: 'Video', plural: 'Videos' },
                admin: { initCollapsed: true, components: rowLabel, condition: (_, s) => !s?.feed },
                fields: [
                  {
                    type: 'row',
                    fields: [
                      { name: 'title', label: 'Title', type: 'text', required: true, admin: { width: '45%' } },
                      { name: 'url', label: 'YouTube link', type: 'text', required: true, admin: { width: '35%', placeholder: 'https://www.youtube.com/watch?v=…' } },
                      { name: 'date', label: 'Date', type: 'date', admin: { width: '20%', date: { pickerAppearance: 'dayOnly' } } },
                    ],
                  },
                ],
              },
            ],
          },
          {
            name: 'contactForm',
            label: 'Get Started form (Let’s Transform Your Business)',
            type: 'group',
            admin: { description: GET_STARTED_HELP },
            fields: [{ name: 'show', label: 'Show the form', type: 'checkbox', defaultValue: false }],
          },
        ],
      },
      listingLayoutTab,
    ],
  },
]

/** Only one template per type is used on all pages: marking one clears the flag on the others. */
const keepOneDefault: CollectionAfterChangeHook = async ({ doc, req, context }) => {
  if (context.skipDefaultSync || !doc.isDefault || doc._status === 'draft') return doc
  const { docs } = await req.payload.find({
    collection: REUSE_TEMPLATES_SLUG as 'reuse-templates',
    where: { and: [{ templateType: { equals: doc.templateType } }, { isDefault: { equals: true } }, { id: { not_equals: doc.id } }] },
    depth: 0,
    limit: 50,
    overrideAccess: true,
    req,
  })
  for (const other of docs) {
    await req.payload.update({
      collection: REUSE_TEMPLATES_SLUG as 'reuse-templates',
      id: other.id,
      data: { isDefault: false },
      overrideAccess: true,
      context: { skipDefaultSync: true },
      req,
    })
  }
  return doc
}

export const ReuseTemplates: CollectionConfig = {
  slug: REUSE_TEMPLATES_SLUG,
  labels: { singular: 'Reuse Template', plural: 'Reuse Templates' },
  admin: {
    useAsTitle: 'title',
    group: 'Appearance',
    defaultColumns: ['title', 'templateType', 'isDefault', '_status', 'updatedAt'],
    description: 'Header, footer, listing and post pages, reusable blocks and other parts used across the site. Edit and publish once; every page using it updates.',
    // Preview the whole site with this template (drafts included).
    preview: (doc, { req }) => absolutePreviewURL(req, REUSE_TEMPLATES_SLUG, doc?.id as number | undefined),
    livePreview: {
      url: ({ data, req }) => absolutePreviewURL(req, REUSE_TEMPLATES_SLUG, data?.id),
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  access: {
    read: publishedOrLoggedIn,
    create: editorsOnly,
    update: editorsOnly,
    delete: editorsOnly,
  },
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 30,
  },
  // Deleting moves a template to the Trash first (restorable), so the default header or footer
  // cannot be lost in one click.
  trash: true,
  hooks: { afterChange: [keepOneDefault] },
  fields: [
    { name: 'title', label: 'Title', type: 'text', required: true },
    {
      name: 'templateType',
      label: 'Type',
      type: 'select',
      required: true,
      options: [...TEMPLATE_TYPES],
      admin: { position: 'sidebar' },
    },
    {
      name: 'isDefault',
      label: 'Use on all pages',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        // List column: "✓ Yes" / "—" instead of a raw true / false.
        components: { Cell: '/components/admin/BooleanCell#BooleanCell' },
        position: 'sidebar',
        description: 'The published template of this type with this ticked is shown on every page.',
        // A listing page template is used on the category pages it names instead.
        // Listing and post page templates are used on the categories they name instead.
        condition: (data) => !['listing', 'single', 'block'].includes(data?.templateType),
      },
    },
    { name: 'header', label: 'Header', type: 'group', admin: { condition: isType('header'), hideGutter: true }, fields: headerFields },
    { name: 'footer', label: 'Footer', type: 'group', admin: { condition: isType('footer'), hideGutter: true }, fields: footerFields },
    { name: 'listing', label: 'Listing page', type: 'group', admin: { condition: isType('listing'), hideGutter: true }, fields: listingFields },
    { name: 'single', label: 'Post page', type: 'group', admin: { condition: isType('single'), hideGutter: true }, fields: singleFields },
    {
      // A block saved once and placed in any post or page ("Reusable block" in the editor's block
      // library); editing it here updates every page that uses it.
      name: 'block',
      label: 'Reusable block',
      type: 'group',
      admin: {
        condition: isType('block'),
        hideGutter: true,
        description: 'Build it from Sections (the same sections as pages). Publish it, then add it to posts and pages from the “+” block library, under “Reusable blocks”.',
      },
      fields: [
        {
          // Payload Blocks: full-width sections with plain fields (heading, image, button…), drawn by
          // src/sections/RenderSections.tsx, the same sections pages use.
          name: 'sections',
          label: 'Sections',
          type: 'blocks',
          blocks: templateSections,
          labels: { singular: 'Section', plural: 'Sections' },
          admin: { initCollapsed: false },
        },
        {
          name: 'content',
          label: 'Text and blocks',
          type: 'richText',
          editor: reusableBlockEditor,
          admin: {
            description: 'Shown below the sections. For text, FAQs, CTA cards and the other “+” blocks.',
            // A block built from sections only shows this box while it still has content (the imported
            // Elementor layouts), so new section blocks keep one simple editor.
            condition: (_, sibling) => !rowCount(sibling?.sections) || hasContent(sibling?.content),
          },
        },
        elementorLayoutField,
      ],
    },
  ],
}
