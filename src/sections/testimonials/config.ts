import type { Block } from 'payload'

import { autoplayField, headingFields, linkField, mediaField, perViewField } from '../fields'

/**
 * "Hear from Our Elite Clients" (kanerika.com home, Elementor e929150 with templates 130776 and 170191):
 * a photo collage, a carousel of client testimonials (quotes or videos), a carousel of review-platform
 * ratings, and a button.
 */
export const Testimonials: Block = {
  slug: 'testimonials',
  labels: { singular: 'Testimonials', plural: 'Testimonials' },
  interfaceName: 'TestimonialsSection',
  fields: [
    ...headingFields('heading', 'Heading'),
    {
      name: 'photoColumns',
      label: 'Photo collage (desktop only)',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Column', plural: 'Columns' },
      admin: {
        initCollapsed: true,
        description: 'Up to 8 columns of photos, centred vertically. Hidden on tablet and mobile.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            mediaField('photos', 'Photos', { hasMany: true, admin: { width: '70%' } } as never),
            {
              name: 'square',
              label: 'Square photos (140 × 140)',
              type: 'checkbox',
              defaultValue: false,
              admin: { width: '30%', style: { alignSelf: 'center' } },
            },
          ],
        },
      ],
    },
    {
      name: 'testimonials',
      label: 'Testimonials',
      type: 'array',
      labels: { singular: 'Testimonial', plural: 'Testimonials' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '40%' } },
            { name: 'role', label: 'Role | Company', type: 'text', admin: { width: '60%', placeholder: 'CEO | AHAVA Dead Sea Laboratories' } },
          ],
        },
        mediaField('photo', 'Photo'),
        {
          name: 'quote',
          label: 'Quote',
          type: 'textarea',
          admin: { rows: 3, description: 'Leave empty when the testimonial is a video.' },
        },
        { name: 'rating', label: 'Stars', type: 'number', defaultValue: 5, min: 0, max: 5 },
        {
          type: 'row',
          fields: [
            { name: 'videoUrl', label: 'YouTube video URL', type: 'text', admin: { width: '50%', description: 'Shown instead of the quote.' } },
            mediaField('videoPoster', 'Video poster', { admin: { width: '50%' } }),
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { ...perViewField(3, 2, 1), admin: { width: '60%' } } as never,
        { ...autoplayField(2), admin: { width: '40%' } } as never,
      ],
    },
    { name: 'reviewsHeading', label: 'Reviews heading', type: 'text', defaultValue: 'Reviews That Speak for Themselves' },
    {
      name: 'reviews',
      label: 'Reviews',
      type: 'array',
      labels: { singular: 'Review', plural: 'Reviews' },
      admin: { initCollapsed: true, components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'platform', label: 'Platform', type: 'text', admin: { width: '40%', placeholder: 'Gartner' } },
            mediaField('logo', 'Platform logo', { admin: { width: '40%' } }),
            { name: 'logoHeight', label: 'Logo height (px)', type: 'number', defaultValue: 28, min: 16, max: 60, admin: { width: '20%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'rating', label: 'Rating (out of 5)', type: 'number', defaultValue: 5, min: 0, max: 5, admin: { width: '33%', step: 0.1 } },
            { name: 'count', label: 'Number of reviews', type: 'text', admin: { width: '33%', placeholder: '19 reviews' } },
            { name: 'url', label: 'Read More link', type: 'text', admin: { width: '34%' } },
          ],
        },
        { name: 'quote', label: 'Quote', type: 'textarea', admin: { rows: 2 } },
        {
          type: 'row',
          fields: [
            { name: 'author', label: 'Reviewer', type: 'text', admin: { width: '50%' } },
            { name: 'role', label: 'Role / company', type: 'text', admin: { width: '50%' } },
          ],
        },
      ],
    },
    { ...autoplayField(3), name: 'reviewsAutoplay', label: 'Reviews autoplay (seconds, 0 = off)' } as never,
    linkField('button', 'Button', { style: 'blue' }),
  ],
}
