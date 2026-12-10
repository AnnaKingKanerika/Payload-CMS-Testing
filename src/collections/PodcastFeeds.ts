import type { CollectionAfterChangeHook, CollectionBeforeValidateHook, CollectionConfig } from 'payload'

import { APIError } from 'payload'
import { revalidateTag } from 'next/cache'

import { editorsOnly } from '../access'
import { colorField } from '../blocks/fields'
import { clearSiteCache } from '../lib/site/siteCache'

/**
 * Tools → Podcast Episodes: every episode of a podcast (The Digital Shift by Kanerika), read from
 * its public RSS feed, the one Spotify and Apple Podcasts publish from, and shown as a grid of cards
 * that play in place. New episodes appear on their own (the feed is read again every few hours), so
 * nobody adds Spotify players by hand. Shown with the "Podcast Episodes" block or the shortcode
 * [podcast-feed id=…] (also in an Elementor "HTML" widget). See src/lib/podcast/feed.ts.
 */

const checkFeedUrl: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data
  if (typeof data.feedUrl === 'string') data.feedUrl = data.feedUrl.trim()
  if (data.feedUrl && !/^https?:\/\/\S+$/i.test(data.feedUrl)) {
    throw new APIError('Paste the podcast’s RSS feed link (it starts with https://).', 400, null, true)
  }
  if (typeof data.feedUrl === 'string' && /open\.spotify\.com/.test(data.feedUrl)) {
    throw new APIError(
      'That is the Spotify page, not the RSS feed. Paste the RSS feed link from the podcast host (for The Digital Shift: https://feed.podbean.com/marketingfy/feed.xml) and put the Spotify link in “Listen link”.',
      400,
      null,
      true,
    )
  }
  return data
}

/** Saved: the episodes are read again, and pages showing them are rebuilt. */
const clearFeedCache: CollectionAfterChangeHook = ({ doc }) => {
  try {
    revalidateTag(`podcast-feed:${doc.id}`, 'max')
  } catch {
    // Not inside Next.js (scripts).
  }
  clearSiteCache()
  return doc
}

const num = (name: string, label: string, defaultValue: number, min: number, max: number, extra: Record<string, unknown> = {}) => ({
  name,
  label,
  type: 'number' as const,
  defaultValue,
  min,
  max,
  admin: { width: '25%', ...extra },
})

export const PodcastFeeds: CollectionConfig = {
  slug: 'podcast-feeds',
  labels: { singular: 'Podcast', plural: 'Podcast Episodes' },
  admin: {
    group: 'Plugins',
    useAsTitle: 'name',
    defaultColumns: ['name', 'feedUrl', 'updatedAt'],
    description:
      'Show every episode of a podcast as cards that play on the page. New episodes appear on their own. Add the podcast here, then put it on a page with the “Podcast Episodes” block or its shortcode.',
    components: { edit: { beforeDocumentControls: ['/components/admin/EditorChrome#EditorChrome'] } },
  },
  // Read: the website shows the episodes to every visitor.
  access: { read: () => true, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  hooks: { beforeValidate: [checkFeedUrl], afterChange: [clearFeedCache] },
  fields: [
    { name: 'name', label: 'Podcast name', type: 'text', required: true, admin: { description: 'For you only, e.g. “The Digital Shift by Kanerika”.' } },
    {
      name: 'feedUrl',
      label: 'RSS feed',
      type: 'text',
      required: true,
      admin: {
        placeholder: 'https://feed.podbean.com/marketingfy/feed.xml',
        description:
          'The podcast’s RSS feed link (from the podcast host; Apple Podcasts also lists it). Episodes, covers and audio are read from it, newest first.',
      },
    },
    {
      name: 'shortcode',
      type: 'ui',
      admin: { components: { Field: '/components/admin/PodcastFeedShortcode#PodcastFeedShortcode' } },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Layout',
          fields: [
            {
              type: 'row',
              fields: [
                num('columns', 'Columns (desktop)', 2, 1, 4),
                num('columnsTablet', 'Columns (tablet)', 1, 1, 3),
                num('columnsMobile', 'Columns (phone)', 1, 1, 2),
                num('gap', 'Space between cards (px)', 24, 0, 60),
              ],
            },
            {
              type: 'row',
              fields: [num('radius', 'Corner rounding (px)', 12, 0, 30), colorField('accentColor', 'Accent colour (play button, Listen link)', { width: '50%' })],
            },
            {
              type: 'row',
              fields: [
                num('perPage', 'Episodes shown first', 10, 1, 200, { width: '33%' }),
                { name: 'loadMore', label: 'Show a “Load more” button', type: 'checkbox', defaultValue: true, admin: { width: '33%' } },
                { name: 'loadMoreText', label: 'Button text', type: 'text', defaultValue: 'Load More', admin: { width: '34%', condition: (_, s) => Boolean(s?.loadMore) } },
              ],
            },
          ],
        },
        {
          label: 'Cards',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'showDate', label: 'Date', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                { name: 'showDuration', label: 'Length', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
              ],
            },
          ],
        },
        {
          label: 'Header',
          fields: [
            { name: 'heading', label: 'Heading above the episodes', type: 'text', admin: { description: 'Optional, e.g. “Latest episodes”.' } },
            {
              type: 'row',
              fields: [
                {
                  name: 'listenUrl',
                  label: 'Listen link',
                  type: 'text',
                  admin: { width: '60%', placeholder: 'https://open.spotify.com/show/…', description: 'The podcast on Spotify: the Spotify icon on each episode links here.' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'listenButton', label: 'Show a “Listen on Spotify” button above the episodes', type: 'checkbox', defaultValue: false, admin: { width: '60%' } },
                { name: 'listenText', label: 'Button text', type: 'text', defaultValue: 'Listen on Spotify', admin: { width: '40%', condition: (_, s) => Boolean(s?.listenButton) } },
              ],
            },
          ],
        },
        {
          label: 'Advanced',
          fields: [
            {
              type: 'row',
              fields: [
                num('maxEpisodes', 'Most episodes', 500, 1, 2000, { width: '50%', description: 'All episodes up to this number (newest first).' }),
                num('cacheHours', 'Refresh every (hours)', 6, 1, 168, { width: '50%', description: 'How often the feed is read again for new episodes. Saving this podcast reads it at once.' }),
              ],
            },
          ],
        },
      ],
    },
  ],
}
