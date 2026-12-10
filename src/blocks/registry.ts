/**
 * The block library of the post editor: one entry per block the "+" sidebar offers.
 *
 * Two kinds of entries:
 * - `node`: a block the editor already has built in (paragraph, heading, image, …). Saved as the
 *   standard Lexical node, so existing posts and the website keep working unchanged. How it is
 *   inserted lives in src/lexical/blockInserter/insert.ts, keyed by slug.
 * - `block`: a Payload block with its own fields (FAQ, CTA, …). Saved as a Lexical "block" node.
 *   `Component` renders it, both on the website (src/components/site/RichText.tsx) and as the
 *   preview inside the editor (src/blocks/BlockPreview.tsx), so both look the same.
 *
 * The sidebar reads this list (through the inserter feature), so a new entry needs no sidebar
 * changes. Keep this file free of CSS imports: the CMS config (and the import scripts) load it.
 * Block styles live in src/blocks/blocks.css.
 */
import type { Block, Field } from 'payload'
import type React from 'react'

import { BookingCalendar, type BookingCalendarProps } from './booking/BookingCalendar'
import { Callout, CALLOUT_COLORS, type CalloutProps } from './callout/Callout'
import { colorField } from './fields'
import { CTA_COLORS, CTA_ICONS, CTA_STYLES, CTACard, type CTACardProps } from './cta/CTACard'
import {
  ExpertQuote,
  ImageHighlight,
  Podcast,
  VideoCTA,
  type ExpertQuoteProps,
  type ImageHighlightProps,
  type PodcastProps,
  type VideoCTAProps,
} from './cta/ContentBlocks'
import { FAQ, type FAQProps } from './faq/FAQ'
import { FormPreview } from './form/FormPreview'
import { YouTubeFeedBlockPreview } from '../components/site/YouTubeFeed/YouTubeFeedBlockPreview'
import { PodcastFeedBlockPreview } from '../components/site/PodcastFeed/PodcastFeedBlockPreview'
import { ReusablePreview } from './reusable/ReusablePreview'
import { DESIGN_BLOCKS } from './library/design'
import { EMBEDS_BLOCKS } from './library/embeds'
import { MEDIA_BLOCKS } from './library/media'
import { TEXT_BLOCKS } from './library/text'
import { WIDGETS_BLOCKS } from './library/widgets'

export const BLOCK_CATEGORIES = [
  { key: 'text', label: 'Text' },
  { key: 'media', label: 'Media' },
  { key: 'design', label: 'Design' },
  { key: 'widgets', label: 'Widgets' },
  { key: 'embeds', label: 'Embeds' },
  { key: 'seo', label: 'SEO' },
  { key: 'custom', label: 'Custom' },
  { key: 'reusable', label: 'Reusable blocks' },
] as const

export type BlockCategory = (typeof BLOCK_CATEGORIES)[number]['key']

type Common = {
  slug: string
  label: string
  /** Name of an icon in src/blocks/icons.tsx. */
  icon: string
  category: BlockCategory
  /** Extra words the sidebar search matches, besides the label. */
  keywords: string[]
}

export type NodeEntry = Common & { kind: 'node' }

export type BlockEntry<P = any> = Common & {
  kind: 'block'
  fields: Field[]
  /**
   * Renders the block (website and editor preview). Plain props, no hooks: works on server and client.
   * A block that needs server data on the website (Reusable block) is drawn there by RichText.tsx.
   */
  Component: React.ComponentType<P>
}

export type RegistryEntry = NodeEntry | BlockEntry

export const BLOCK_REGISTRY: RegistryEntry[] = [
  // Text
  { kind: 'node', slug: 'paragraph', label: 'Paragraph', icon: 'paragraph', category: 'text', keywords: ['text', 'p', 'body'] },

  // Media
  { kind: 'node', slug: 'image', label: 'Image', icon: 'image', category: 'media', keywords: ['photo', 'picture', 'upload', 'img'] },

  // SEO
  {
    kind: 'block',
    slug: 'faq',
    label: 'FAQ',
    icon: 'faq',
    category: 'seo',
    keywords: ['questions', 'answers', 'faq', 'schema', 'accordion', 'q&a'],
    Component: FAQ as React.ComponentType<FAQProps>,
    fields: [
      { name: 'title', label: 'Heading', type: 'text', defaultValue: 'Frequently Asked Questions' },
      {
        name: 'items',
        label: 'Questions',
        type: 'array',
        minRows: 1,
        labels: { singular: 'Question', plural: 'Questions' },
        fields: [
          { name: 'question', label: 'Question', type: 'text', required: true },
          { name: 'answer', label: 'Answer', type: 'textarea', required: true },
        ],
      },
    ],
  },

  // Custom
  {
    kind: 'block',
    // Named "TL;DR" in the editor (its main use); the slug stays "callout" so saved posts are unchanged.
    slug: 'callout',
    label: 'TL;DR',
    icon: 'callout',
    category: 'custom',
    keywords: ['callout', 'tldr', 'tl;dr', 'summary', 'key takeaways', 'note', 'box', 'highlight', 'colour', 'color', 'section', 'notice'],
    Component: Callout as React.ComponentType<CalloutProps>,
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Label', type: 'text', defaultValue: 'TL;DR', admin: { width: '50%', description: 'Small heading in capitals. Leave empty for none.' } },
          { name: 'color', label: 'Colour preset', type: 'select', defaultValue: 'amber', options: [...CALLOUT_COLORS], admin: { width: '50%' } },
        ],
      },
      { name: 'content', label: 'Text', type: 'richText' },
      {
        type: 'collapsible',
        label: 'Custom colours',
        admin: { initCollapsed: true, description: 'Optional: override the preset. Empty = the preset colour.' },
        fields: [
          {
            type: 'row',
            fields: [
              colorField('backgroundColor', 'Background', { width: '33%' }),
              colorField('borderColor', 'Border (left bar)', { width: '33%' }),
              colorField('labelColor', 'Label', { width: '34%' }),
            ],
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'cta',
    label: 'CTA card',
    icon: 'cta',
    category: 'custom',
    keywords: ['call to action', 'button', 'card', 'service', 'checklist', 'datasheet', 'case study', 'demo', 'promo'],
    Component: CTACard as React.ComponentType<CTACardProps>,
    fields: [
      {
        name: 'style',
        label: 'Style',
        type: 'select',
        defaultValue: 'service',
        options: CTA_STYLES.map(({ label, value }) => ({ label, value })),
        admin: { description: 'Sets the colour, the icon and the small label. Changing the CTA card design changes every card of this style.' },
      },
      {
        type: 'row',
        admin: { condition: (_, sibling) => !sibling?.style || sibling.style === 'custom' },
        fields: [
          { name: 'color', label: 'Colour', type: 'select', defaultValue: 'purple', options: [...CTA_COLORS], admin: { width: '50%' } },
          { name: 'icon', label: 'Icon', type: 'select', defaultValue: 'gear', options: [...CTA_ICONS], admin: { width: '50%' } },
        ],
      },
      { name: 'eyebrow', label: 'Small label', type: 'text', admin: { description: 'Empty: the style’s label (e.g. “Case Study”).' } },
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'description', label: 'Text', type: 'textarea', admin: { description: 'Links: <a href="/blogs/example/">link text</a> (add rel="nofollow" if needed).' } },
      {
        type: 'row',
        fields: [
          { name: 'buttonLabel', label: 'Button text', type: 'text', admin: { width: '40%' } },
          { name: 'buttonUrl', label: 'Button link', type: 'text', admin: { width: '45%' } },
          { name: 'newTab', label: 'New tab', type: 'checkbox', defaultValue: true, admin: { width: '15%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'videoCta',
    label: 'Video CTA',
    icon: 'youtubeEmbed',
    category: 'custom',
    keywords: ['youtube', 'video', 'watch', 'cta', 'webinar', 'demo video'],
    Component: VideoCTA as React.ComponentType<VideoCTAProps>,
    fields: [
      { name: 'eyebrow', label: 'Small label', type: 'text', defaultValue: 'Watch on YouTube' },
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'description', label: 'Text', type: 'textarea' },
      { name: 'url', label: 'YouTube link', type: 'text', required: true, admin: { description: 'A youtube.com or youtu.be link.' } },
    ],
  },
  {
    kind: 'block',
    slug: 'podcast',
    label: 'Podcast',
    icon: 'audio',
    category: 'custom',
    keywords: ['spotify', 'podcast', 'episode', 'audio', 'listen'],
    Component: Podcast as React.ComponentType<PodcastProps>,
    fields: [
      { name: 'url', label: 'Spotify link', type: 'text', required: true, admin: { description: 'A Spotify episode or show link.' } },
      { name: 'title', label: 'Title (for screen readers)', type: 'text' },
    ],
  },
  {
    kind: 'block',
    slug: 'expertQuote',
    label: 'Expert Quote',
    icon: 'pullquote',
    category: 'custom',
    keywords: ['quote', 'expert', 'testimonial', 'said', 'citation', 'person'],
    Component: ExpertQuote as React.ComponentType<ExpertQuoteProps>,
    fields: [
      { name: 'quote', label: 'Quote', type: 'textarea', required: true },
      {
        type: 'row',
        fields: [
          { name: 'photo', label: 'Photo', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, admin: { width: '34%' } },
          { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '33%' } },
          { name: 'role', label: 'Role / company', type: 'text', admin: { width: '33%' } },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'sourceText', label: 'Source text', type: 'text', admin: { width: '40%', description: 'E.g. “Said on”.' } },
          { name: 'linkText', label: 'Source link text', type: 'text', admin: { width: '30%' } },
          { name: 'linkUrl', label: 'Source link', type: 'text', admin: { width: '30%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'imageHighlight',
    label: 'Image Highlight',
    icon: 'image',
    category: 'custom',
    keywords: ['infographic', 'diagram', 'image', 'figure', 'chart', 'highlight'],
    Component: ImageHighlight as React.ComponentType<ImageHighlightProps>,
    fields: [
      { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', required: true, filterOptions: { mimeType: { contains: 'image' } } },
      { name: 'caption', label: 'Caption', type: 'text' },
    ],
  },

  // Reusable blocks (website view: src/components/site/RichText.tsx): one block saved in Reuse Templates (type "Reusable block"), shown wherever it is
  // placed; editing it once updates every page. The sidebar also lists each saved one by name.
  {
    kind: 'block',
    slug: 'reusable',
    label: 'Reusable block',
    icon: 'reusable',
    category: 'reusable',
    keywords: ['template', 'synced', 'pattern', 'saved', 'shared', 'global', 'cta'],
    Component: ReusablePreview as React.ComponentType<{ template?: number }>,
    fields: [
      {
        name: 'template',
        label: 'Reusable block',
        type: 'relationship',
        relationTo: 'reuse-templates',
        required: true,
        filterOptions: { templateType: { equals: 'block' } },
        admin: { description: 'Edit it in Appearance → Reuse Templates: every page using it updates.' },
      },
    ],
  },
  // Form Builder plugin: a form built in Payload Form → All Forms. The website draws it (RichText.tsx) and
  // saves the answers in Payload Form → Submissions.
  {
    kind: 'block',
    slug: 'form',
    label: 'Form',
    icon: 'form',
    category: 'widgets',
    keywords: ['form builder', 'contact', 'enquiry', 'signup', 'lead', 'survey', 'register', 'input'],
    Component: FormPreview as React.ComponentType<{ form?: number; heading?: string }>,
    fields: [
      {
        name: 'form',
        label: 'Form',
        type: 'relationship',
        relationTo: 'forms',
        required: true,
        admin: { description: 'Build or edit forms in Payload Form → All Forms. Answers are saved in Payload Form → Submissions.' },
      },
      { name: 'heading', label: 'Heading above the form (optional)', type: 'text' },
    ],
  },
  {
    // WordPress shortcode [dynamic_calendly_widget]: the Microsoft Bookings calendar for the
    // visitor's location (src/lib/booking.ts). One component, used on any page or post.
    kind: 'block',
    slug: 'bookingCalendar',
    label: 'Booking Calendar',
    icon: 'calendar',
    category: 'custom',
    keywords: ['booking', 'calendar', 'meeting', 'schedule', 'consultation', 'microsoft bookings', 'calendly', 'appointment', 'demo'],
    Component: BookingCalendar as React.ComponentType<BookingCalendarProps>,
    fields: [
      {
        name: 'height',
        label: 'Height (px)',
        type: 'number',
        defaultValue: 700,
        min: 320,
        admin: { description: 'The calendar for the visitor’s location (Canada / US regions / rest of the world) is chosen automatically.' },
      },
    ],
  },
  {
    // Tools → YouTube Playlists (like Smash Balloon): a playlist or channel as a grid, carousel, list
    // or gallery. The feed's look is set on the feed, so every page using it stays the same.
    kind: 'block',
    slug: 'youtubeFeed',
    label: 'YouTube Feed',
    icon: 'youtubeEmbed',
    category: 'embeds',
    keywords: ['youtube', 'feed', 'playlist', 'channel', 'videos', 'podcast', 'smash balloon', 'gallery', 'carousel'],
    Component: YouTubeFeedBlockPreview as React.ComponentType<{ feed?: unknown }>,
    fields: [
      {
        name: 'feed',
        label: 'Feed',
        type: 'relationship',
        relationTo: 'youtube-feeds',
        required: true,
        admin: { description: 'Set feeds up (playlist, layout, colours) in Tools → YouTube Playlists.' },
      },
    ],
  },
  {
    // Tools → Podcast Episodes: every episode of a podcast (from its RSS feed) as cards that play in place.
    kind: 'block',
    slug: 'podcastFeed',
    label: 'Podcast Episodes',
    icon: 'audio',
    category: 'embeds',
    keywords: ['podcast', 'episodes', 'spotify', 'audio', 'digital shift', 'rss', 'listen'],
    Component: PodcastFeedBlockPreview as React.ComponentType<{ feed?: unknown }>,
    fields: [
      {
        name: 'feed',
        label: 'Podcast',
        type: 'relationship',
        relationTo: 'podcast-feeds',
        required: true,
        admin: { description: 'Set podcasts up (RSS feed, layout, colours) in Tools → Podcast Episodes.' },
      },
    ],
  },
  // WordPress core blocks, one file per inserter category (src/blocks/library).
  ...TEXT_BLOCKS,
  ...MEDIA_BLOCKS,
  ...DESIGN_BLOCKS,
  ...WIDGETS_BLOCKS,
  ...EMBEDS_BLOCKS,
]

export const isBlockEntry = (e: RegistryEntry): e is BlockEntry => e.kind === 'block'

export const blockEntry = (slug: string): BlockEntry | undefined =>
  BLOCK_REGISTRY.find((e): e is BlockEntry => isBlockEntry(e) && e.slug === slug)

/**
 * Payload block configs for BlocksFeature. The editor preview is the shared BlockPreview.
 * `exclude`: blocks left out (a reusable block's own editor leaves out "Reusable block").
 */
export const payloadBlocks = (exclude: string[] = []): Block[] =>
  BLOCK_REGISTRY.filter(isBlockEntry).filter((e) => !exclude.includes(e.slug)).map((e) => ({
    slug: e.slug,
    labels: { singular: e.label, plural: e.label },
    fields: e.fields,
    admin: {
      disableBlockName: true,
      components: { Block: { path: '/blocks/BlockPreview#BlockPreview', clientProps: { blockType: e.slug } } },
    },
  }))

/** What the sidebar needs to know about each entry (sent to the browser). */
export type InserterItem = Pick<RegistryEntry, 'slug' | 'label' | 'icon' | 'category' | 'keywords' | 'kind'> & {
  /** Unique key in the sidebar (defaults to the slug; saved reusable blocks share one slug). */
  key?: string
  /** Field values the block starts with (a saved reusable block: its template). */
  fields?: Record<string, unknown>
}

export const inserterItems = (): InserterItem[] =>
  BLOCK_REGISTRY.map(({ slug, label, icon, category, keywords, kind }) => ({ slug, label, icon, category, keywords, kind }))
