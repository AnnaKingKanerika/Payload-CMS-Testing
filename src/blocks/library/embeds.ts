import type React from 'react'

import { EmbedBlock, XEmbedBlock, YouTubeEmbedBlock } from '../embeds/embeds'
import type { RegistryEntry } from '../registry'

/**
 * "embeds" blocks of the block library (WordPress-style inserter). Listed in registry.ts after the
 * built-in entries; icons in embeds.icons.tsx, styles in embeds.css. Each Component draws the
 * block in the editor and on the website (src/blocks/embeds/embeds.tsx).
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
const C = (c: unknown) => c as React.ComponentType<any>
const caption = { name: 'caption', label: 'Caption', type: 'text' as const }

export const EMBEDS_BLOCKS: RegistryEntry[] = [
  {
    kind: 'block',
    slug: 'embed',
    label: 'Embed',
    icon: 'embed',
    category: 'embeds',
    keywords: ['iframe', 'vimeo', 'linkedin', 'map', 'google maps', 'spotify', 'loom', 'calendly', 'figma', 'oembed', 'video'],
    Component: C(EmbedBlock),
    fields: [
      {
        name: 'url',
        label: 'Address',
        type: 'text',
        required: true,
        admin: {
          placeholder: 'https://vimeo.com/123456789',
          description: 'YouTube, Vimeo, Loom, LinkedIn post, Google Maps, Spotify, Calendly or Figma. Other addresses show as a link.',
        },
      },
      {
        type: 'row',
        fields: [
          { name: 'title', label: 'Title (for screen readers)', type: 'text', admin: { width: '60%' } },
          {
            name: 'aspect',
            label: 'Shape',
            type: 'select',
            defaultValue: 'auto',
            options: [
              { label: 'Automatic', value: 'auto' },
              { label: 'Wide 16:9', value: '16:9' },
              { label: 'Cinema 21:9', value: '21:9' },
              { label: 'Standard 4:3', value: '4:3' },
              { label: 'Square 1:1', value: '1:1' },
              { label: 'Tall 9:16', value: '9:16' },
            ],
            admin: { width: '40%' },
          },
        ],
      },
      caption,
    ],
  },
  {
    kind: 'block',
    slug: 'xEmbed',
    label: 'X Embed',
    icon: 'xEmbed',
    category: 'embeds',
    keywords: ['twitter', 'tweet', 'x', 'post', 'social'],
    Component: C(XEmbedBlock),
    fields: [
      { name: 'url', label: 'Post address', type: 'text', required: true, admin: { placeholder: 'https://x.com/kanerika/status/1234567890' } },
      {
        name: 'text',
        label: 'Quote (optional)',
        type: 'textarea',
        admin: { description: 'The post’s words, shown on the card before the visitor loads the post from X.' },
      },
      caption,
    ],
  },
  {
    kind: 'block',
    slug: 'youtubeEmbed',
    label: 'YouTube Embed',
    icon: 'youtubeEmbed',
    category: 'embeds',
    keywords: ['youtube', 'video', 'yt', 'watch'],
    Component: C(YouTubeEmbedBlock),
    fields: [
      { name: 'url', label: 'Video address', type: 'text', required: true, admin: { placeholder: 'https://www.youtube.com/watch?v=…' } },
      {
        type: 'row',
        fields: [
          { name: 'title', label: 'Title (for screen readers)', type: 'text', admin: { width: '60%' } },
          { name: 'start', label: 'Start at', type: 'text', admin: { width: '40%', placeholder: '1:30', description: 'Optional, as 90 or 1:30.' } },
        ],
      },
      caption,
    ],
  },
]
