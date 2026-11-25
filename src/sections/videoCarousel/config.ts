import type { Block } from 'payload'

import { autoplayField, linkField, mediaField } from '../fields'

/**
 * Heading, text and button beside a carousel of YouTube videos (kanerika.com home:
 * "Watch What We've Built"). Videos show a poster and load YouTube only when played.
 */
export const VideoCarousel: Block = {
  slug: 'videoCarousel',
  labels: { singular: 'Video Carousel', plural: 'Video Carousels' },
  interfaceName: 'VideoCarouselSection',
  fields: [
    { name: 'heading', label: 'Heading', type: 'text', required: true },
    { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 2 } },
    linkField('button', 'Button', { style: 'blue' }),
    {
      name: 'videos',
      label: 'Videos',
      type: 'array',
      minRows: 1,
      labels: { singular: 'Video', plural: 'Videos' },
      admin: { components: { RowLabel: '/components/admin/RowLabel#RowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'url', label: 'YouTube URL', type: 'text', required: true, admin: { width: '50%' } },
            { name: 'title', label: 'Title', type: 'text', admin: { width: '50%', description: 'For screen readers and the player.' } },
          ],
        },
        mediaField('poster', 'Poster image', { admin: { description: 'Empty: YouTube’s thumbnail is used.' } }),
      ],
    },
    autoplayField(2),
  ],
}
