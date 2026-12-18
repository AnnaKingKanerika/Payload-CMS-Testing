import type { Field } from 'payload'

import { createContentType } from './createContentType'
import { image, wysiwyg } from '../fields/shared'
import { urlField } from '../fields/url'

const half = { width: '50%' } as const

const counter = (n: 1 | 2 | 3): Field => ({
  type: 'row',
  fields: [
    {
      name: `counter_${n}_number`,
      label: `Counter ${n} Number`,
      type: 'text',
      admin: {
        ...half,
        description: 'Only the figure, e.g. 73, 40% or 3x. Put the words (e.g. "Reports Migrated") in the Text field next to it.',
      },
    },
    {
      name: `counter_${n}_text`,
      label: `Counter ${n} Text`,
      type: 'text',
      admin: { ...half, placeholder: `${['1st', '2nd', '3rd'][n - 1]} Counter Text` },
    },
  ],
})

/**
 * WordPress: case-study (URL /case-studies/{slug}/). ACF group "Case Study Fields" (35 fields),
 * shown here as one box per section, with the ACF placeholders and column widths.
 * ACF names with "&" (challenges_&_solutions_*) are stored as challenges_and_solutions_*.
 */
export const CaseStudies = createContentType({
  slug: 'case-studies',
  singular: 'Case Study',
  plural: 'Case Studies',
  wpType: 'case-study',
  urlPrefix: '/case-studies',
  taxonomies: ['categories', 'tags', 'domains', 'industries', 'services'],
  sidebarFields: [
    {
      // ACF "read time" (posts and case studies)
      name: 'read_time',
      label: 'Read time',
      type: 'number',
      min: 0,
      defaultValue: 0,
      // Not shown by the case study layout (kanerika.com shows no read time there): hidden, value kept.
      admin: { position: 'sidebar', hidden: true },
    },
  ],
  metaBoxes: [
    {
      label: 'Banner',
      fields: [
        {
          name: 'banner_subtitle',
          label: 'Banner Subtitle',
          type: 'text',
          admin: { placeholder: 'Data entered here will be shown after the post title in the banner' },
        },
        counter(1),
        counter(2),
        counter(3),
      ],
    },
    {
      label: 'Overview',
      fields: [
        {
          type: 'row',
          fields: [
            { ...image('overview', 'Overview Image'), admin: { width: '33%' } },
            { name: 'overview_title', label: 'Overview Title', type: 'text', admin: { width: '67%' } },
          ],
        },
        wysiwyg('overview_text', 'Overview Text'),
      ],
    },
    {
      label: 'Challenges & Solutions',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'challenges_and_solutions_subtitle', label: 'Challenges & Solutions Subtitle', type: 'text', admin: half },
            { name: 'challenges_and_solutions_title', label: 'Challenges & Solutions Title', type: 'text', admin: half },
          ],
        },
        wysiwyg('challenges_and_solutions_paragraph', 'Challenges & Solutions Paragraph'),
        {
          type: 'row',
          fields: [
            { name: 'challenges_title', label: 'Challenges Title', type: 'text', admin: half },
            { name: 'solutions_title', label: 'Solutions Title', type: 'text', admin: half },
          ],
        },
        {
          type: 'row',
          fields: [
            { ...wysiwyg('challenges_list', 'Challenges List'), admin: half } as Field,
            { ...wysiwyg('solutions_list', 'Solutions List'), admin: half } as Field,
          ],
        },
        urlField('add_case_study_video', 'Add Case Study Video', {
          description: 'oEmbed URL (YouTube, Vimeo, ...)',
        }),
      ],
    },
    {
      label: 'Technological Arsenal',
      fields: [
        { name: 'technological_arsenal_title', label: 'Technological Arsenal Title', type: 'text' },
        {
          type: 'row',
          fields: [1, 2, 3, 4, 5].map((n) => ({
            ...image(`technological_arsenal_image_${n}`, `Technological Arsenal Image ${n}`),
            admin: { width: '20%' },
          })),
        },
      ],
    },
    {
      label: 'Business Impact',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'business_impact_subtitle', label: 'Business Impact Subtitle', type: 'text', admin: half },
            { name: 'business_impact_title', label: 'Business Impact Title', type: 'text', admin: half },
          ],
        },
        image('business_impact_image', 'Business Impact Image'),
        wysiwyg('business_impact_list', 'Business Impact List'),
      ],
    },
    {
      label: 'Why Kanerika',
      fields: [
        { name: 'why_kanerika', label: 'Why Kanerika', type: 'text' },
        {
          type: 'row',
          fields: [
            { ...image('why_kanerika_image', 'Why Kanerika Image'), admin: half },
            { ...wysiwyg('why_kanerika_text', 'Why Kanerika Text'), admin: half } as Field,
          ],
        },
      ],
    },
    {
      label: 'Testimonial',
      fields: [
        wysiwyg('testimonial_content', 'Testimonial Content'),
        {
          type: 'row',
          fields: [
            { ...image('testimonial_image', 'Testimonial Image'), admin: { width: '33%' } },
            { name: 'testimonial_name', label: 'Testimonial Name', type: 'text', admin: { width: '33%' } },
            { name: 'testimonial_title', label: 'Testimonial Title', type: 'text', admin: { width: '34%' } },
          ],
        },
      ],
    },
  ],
})
