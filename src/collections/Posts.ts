import { createContentType } from './createContentType'
import { image, wysiwyg } from '../fields/shared'
import { urlField } from '../fields/url'
import { inCategory, whenChecked } from '../lib/admin/locationRules'

/**
 * WordPress: post. URL /{category}/{slug}/ (permalink /%category%/%postname%/): of the post's
 * categories, the one with the lowest WordPress ID, as WordPress does.
 * One box per ACF field group, with the group's WordPress title, location rule and field
 * settings (defaults, conditional logic) from wp-exports/acf-export-2026-11-18.json.
 */
/**
 * Which categories use which box, from WordPress's data (Nov 2026): Reviewed By / Read time are
 * set on articles (Blogs, Newsroom…), FAQs on the blog categories, the YouTube link on blogs. A box
 * no post of a category uses is hidden for it (Glossary posts use none). Hidden boxes keep their data.
 */
const ARTICLES = ['blogs', 'listing-blogs', 'unlisted-blogs', 'newsroom'] as const
const BLOGS = ['blogs', 'listing-blogs', 'unlisted-blogs'] as const

export const Posts = createContentType({
  slug: 'posts',
  singular: 'Post',
  plural: 'Posts',
  wpType: 'post · URL: /{category}/{slug}/',
  taxonomies: ['categories', 'tags', 'domains', 'industries', 'services'],
  hasExcerpt: true,
  hasAuthor: true,
  metaBoxes: [
    {
      // ACF "Post Standard" (all posts in WordPress; used by articles only)
      label: 'Post Standard',
      condition: inCategory(...ARTICLES),
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'reviewed_by', label: 'Reviewed By', type: 'relationship', relationTo: 'users' },
            {
              // Kept (WordPress data) but not shown: the post's date is the Published Date in the sidebar.
              name: 'post_date_standard',
              label: 'Post Date',
              type: 'date',
              admin: { hidden: true, date: { pickerAppearance: 'dayOnly', displayFormat: 'EEEE, MMMM d, yyyy' } },
            },
          ],
        },
        {
          // WordPress ACF "substantive_update_date" (Blogs only): src/lib/site/postDates.ts.
          name: 'substantive_update_date',
          label: 'Last Updated',
          type: 'date',
          admin: {
            condition: inCategory('blogs'),
            date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' },
            description:
              'The day the post was substantially updated. Shown as "Last Updated" under the title and used as the modified date for search engines. It only counts when it is after the published date and not in the future; otherwise the published date is used.',
          },
        },
      ],
    },
    {
      // ACF "read time" (posts and case studies; used by articles)
      label: 'Read time',
      condition: inCategory(...ARTICLES),
      fields: [
        {
          name: 'read_time',
          label: 'Read time (minutes)',
          type: 'number',
          min: 0,
          defaultValue: 0,
          // Used by the post layouts' "N min read"; 0 = worked out from the text (200 words a minute).
          admin: { description: '0 = calculated from the text (200 words a minute). Enter a number to show that instead.' },
        },
      ],
    },
    {
      // ACF "ACF FAQ Data": post_category == blogs (Listing / Unlisted Blogs use FAQs too)
      label: 'FAQ Data',
      description: 'Shown for posts in the Blogs categories.',
      condition: inCategory(...BLOGS),
      fields: [
        { name: 'faq_toggle_button', label: 'Turn on FAQ for this post', type: 'checkbox', defaultValue: true },
        {
          name: 'faq_data_v1',
          label: 'FAQ Data',
          type: 'array',
          labels: { singular: 'FAQ', plural: 'FAQs' },
          admin: { condition: whenChecked('faq_toggle_button') },
          fields: [
            { name: 'faq_question_v2', label: 'FAQ Question', type: 'text' },
            wysiwyg('faq_answer_v2', 'FAQ Answer'),
          ],
        },
        {
          name: 'faq_shortcode_v2',
          label: 'FAQ Shortcode',
          type: 'text',
          defaultValue: '[blog_faq]',
          admin: { condition: whenChecked('faq_toggle_button') },
        },
      ],
    },
    {
      // ACF "Spotlight Section Banner Image": post_category == spotlight
      label: 'Spotlight Section Banner Image',
      description: 'Shown for posts in the Spotlight category.',
      condition: inCategory('spotlight'),
      fields: [image('spotlight_banner', 'Spotlight Banner')],
    },
    {
      // ACF "Infographics Download Link": post_category == infographics
      label: 'Infographics Download Link',
      description: 'Shown for posts in the Infographics category.',
      condition: inCategory('infographics'),
      fields: [
        {
          ...image('infographic_pdf', 'Infographic PDF'),
          filterOptions: { mimeType: { equals: 'application/pdf' } },
          admin: { description: 'The full infographic. Visitors get it after filling in the download form (it opens in a new tab).' },
        },
        urlField('infographics_download_link', 'Infographics Download Link', {
          description: 'Only needed when the file is somewhere else. The PDF above is used first.',
        }),
        {
          ...image('infographic_preview_image', 'Infographic Preview Image'),
          admin: { description: 'Shown on the post page with its lower part blurred. Empty: the featured image is used.' },
        },
        { name: 'infographic_about', label: 'Infographic About', type: 'textarea' },
      ],
    },
    {
      // ACF "Whitepaper Fields": post_category == whitepapers
      label: 'Whitepaper Fields',
      description: 'Shown for posts in the Whitepapers category.',
      condition: inCategory('whitepapers'),
      fields: [
        {
          ...image('whitepaper_pdf', 'Whitepaper PDF'),
          filterOptions: { mimeType: { equals: 'application/pdf' } },
        },
      ],
    },
    {
      // ACF "Youtube Video Link" (all posts in WordPress; used by blogs). Last, below the other boxes.
      label: 'YouTube Video Link',
      description: 'A video about this post: shown at the end of the article (with an HD preview).',
      condition: inCategory(...BLOGS),
      fields: [urlField('youtube_video_link', 'YouTube Video Link')],
    },
  ],
})
