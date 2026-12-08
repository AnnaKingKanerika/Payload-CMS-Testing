import type { CollectionAfterChangeHook, CollectionBeforeValidateHook, CollectionConfig, PayloadRequest } from 'payload'

import { APIError } from 'payload'
import { revalidateTag } from 'next/cache'

import { editorsOnly } from '../access'
import { colorField } from '../blocks/fields'
import { parseSource, resolveHandle } from '../lib/youtube/feed'

/**
 * Tools → YouTube Playlists, like Smash Balloon's "Feeds for YouTube" (and the WordPress plugin
 * yt-playlist-manager): a playlist or channel shown as a grid, carousel or list of videos that play
 * in a popup. One feed is set up here and shown anywhere with the "YouTube Feed" block or the
 * shortcode [youtube-feed id=…] (WordPress's [youtube-feed feed=…] works too, via "WordPress feed
 * number"). Videos are read from YouTube on the server and cached (src/lib/youtube/feed.ts).
 */

/** Playlist / channel link → the stored source (a handle is looked up once, on save). */
const resolveSource: CollectionBeforeValidateHook = async ({ data, originalDoc }) => {
  if (!data) return data
  const input = (data.source ?? originalDoc?.source) as string | undefined
  if (input === originalDoc?.source && originalDoc?.sourceId) return data
  const parsed = parseSource(input)
  if (!parsed) {
    throw new APIError('Paste a YouTube playlist link (…/playlist?list=…), a channel link, a channel ID (UC…) or a handle (@name).', 400, null, true)
  }
  if (parsed.type === 'handle') {
    const id = await resolveHandle(parsed.id)
    if (!id) throw new APIError(`Could not find the YouTube channel ${parsed.id}. Check the handle, or paste the channel link.`, 400, null, true)
    data.sourceType = 'channel'
    data.sourceId = id
  } else {
    data.sourceType = parsed.type
    data.sourceId = parsed.id
  }
  return data
}

/** Saved: the feed's cached videos are read again on the next visit. */
const clearFeedCache: CollectionAfterChangeHook = ({ doc }) => {
  try {
    revalidateTag(`youtube-feed:${doc.id}`, 'max')
  } catch {
    // Not inside Next.js (scripts).
  }
  return doc
}

export function youtubeFeedPreviewURL(req: PayloadRequest | { headers: Headers; payload: { config: { serverURL?: string } } }, id: unknown) {
  if (id == null || id === '') return null
  const path = `/youtube-feed-preview/${id}/`
  const configured = process.env.NEXT_PUBLIC_SERVER_URL || req.payload.config.serverURL
  if (configured) return `${configured.replace(/\/$/, '')}${path}`
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!host) return path
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0] ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  return `${proto}://${host}${path}`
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

export const YouTubeFeeds: CollectionConfig = {
  slug: 'youtube-feeds',
  labels: { singular: 'YouTube Playlist', plural: 'YouTube Playlists' },
  admin: {
    group: 'Tools',
    useAsTitle: 'name',
    defaultColumns: ['name', 'source', 'layout', 'wpFeedId', 'updatedAt'],
    description:
      'Show a YouTube playlist or channel on the website, like Smash Balloon. Set a feed up here, then add it to a page or post with the “YouTube Feed” block, or paste its shortcode.',
    livePreview: {
      url: ({ data, req }) => youtubeFeedPreviewURL(req as never, data?.id) ?? '',
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1280, height: 900 },
      ],
    },
    preview: (doc, { req }) => youtubeFeedPreviewURL(req as never, doc?.id),
    components: { edit: { beforeDocumentControls: ['/components/admin/EditorChrome#EditorChrome'] } },
  },
  // Read: the website shows the feeds to every visitor.
  access: { read: () => true, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  hooks: { beforeValidate: [resolveSource], afterChange: [clearFeedCache] },
  fields: [
    { name: 'name', label: 'Feed name', type: 'text', required: true, admin: { description: 'For you only, e.g. “The Digital Shift podcast”.' } },
    {
      name: 'source',
      label: 'YouTube playlist or channel',
      type: 'text',
      required: true,
      admin: {
        placeholder: 'https://www.youtube.com/playlist?list=PL… or https://www.youtube.com/@kanerika',
        description: 'Paste a playlist link, a channel link, a channel ID (UC…) or a handle (@name). The playlist or channel must be public.',
      },
    },
    {
      name: 'shortcode',
      type: 'ui',
      admin: { components: { Field: '/components/admin/YouTubeFeedShortcode#YouTubeFeedShortcode' } },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Layout',
          fields: [
            {
              name: 'layout',
              label: 'Layout',
              type: 'select',
              defaultValue: 'grid',
              options: [
                { label: 'Grid', value: 'grid' },
                { label: 'Carousel (slider)', value: 'carousel' },
                { label: 'List (thumbnail beside text)', value: 'list' },
                { label: 'Gallery (one large player + thumbnails)', value: 'gallery' },
              ],
            },
            {
              type: 'row',
              fields: [
                num('columns', 'Columns: desktop', 3, 1, 6),
                num('columnsTablet', 'Columns: tablet', 2, 1, 4),
                num('columnsMobile', 'Columns: mobile', 1, 1, 2),
                num('gap', 'Space between (px)', 20, 0, 60),
              ],
            },
            {
              type: 'row',
              fields: [num('radius', 'Corner rounding (px)', 12, 0, 30), colorField('accentColor', 'Accent colour (play icon, buttons)', { width: '50%' })],
            },
          ],
        },
        {
          label: 'Videos',
          fields: [
            {
              type: 'row',
              fields: [
                num('perPage', 'Videos shown at first', 6, 1, 50, { description: 'Then “Load more” shows this many more.' }),
                num('maxVideos', 'Most videos', 50, 1, 500, {
                  description: 'Without a YouTube API key, YouTube gives the 15 newest only.',
                }),
                {
                  name: 'sort',
                  label: 'Order',
                  type: 'select',
                  defaultValue: 'playlist',
                  options: [
                    { label: 'As in the playlist', value: 'playlist' },
                    { label: 'Newest first', value: 'newest' },
                  ],
                  admin: { width: '25%' },
                },
                num('cacheHours', 'Refresh every (hours)', 6, 1, 168, { description: 'New videos appear within this time. Saving the feed refreshes it now.' }),
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'loadMore', label: 'Show a “Load more” button', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
                { name: 'loadMoreText', label: 'Button text', type: 'text', defaultValue: 'Load More', admin: { width: '50%', condition: (_, s) => Boolean(s?.loadMore) } },
              ],
            },
          ],
        },
        {
          label: 'Video cards',
          fields: [
            {
              name: 'playMode',
              label: 'When a video is clicked',
              type: 'select',
              defaultValue: 'popup',
              options: [
                { label: 'Play in a popup (lightbox)', value: 'popup' },
                { label: 'Play in place', value: 'inline' },
                { label: 'Open on YouTube (new tab)', value: 'youtube' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showTitle', label: 'Title', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                { name: 'showDate', label: 'Date', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
                { name: 'showDescription', label: 'Description', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
                { name: 'showPlayIcon', label: 'Play icon', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
              ],
            },
            num('descriptionLength', 'Description length (characters)', 150, 20, 1000, {
              width: '50%',
              condition: (_: unknown, s: { showDescription?: boolean }) => Boolean(s?.showDescription),
            }),
          ],
        },
        {
          label: 'Header & subscribe',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'heading', label: 'Heading above the videos', type: 'text', admin: { width: '50%', description: 'Optional, e.g. “Latest episodes”.' } },
                { name: 'showChannel', label: 'Show the channel name', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'subscribeButton', label: 'Show a “Subscribe” button', type: 'checkbox', defaultValue: true, admin: { width: '50%' } },
                { name: 'subscribeText', label: 'Button text', type: 'text', defaultValue: 'Subscribe', admin: { width: '50%', condition: (_, s) => Boolean(s?.subscribeButton) } },
              ],
            },
            {
              name: 'channelUrl',
              label: 'Subscribe link',
              type: 'text',
              admin: {
                condition: (_, s) => Boolean(s?.subscribeButton),
                placeholder: 'https://www.youtube.com/@kanerika?sub_confirmation=1',
                description: 'Empty: the playlist’s channel.',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'wpFeedId',
      label: 'WordPress feed number',
      type: 'number',
      unique: true,
      admin: {
        position: 'sidebar',
        description: 'The Smash Balloon feed this replaces, so its shortcode [youtube-feed feed=N] keeps working. Optional.',
      },
    },
    { name: 'sourceType', type: 'text', admin: { position: 'sidebar', readOnly: true, description: 'Found from the link.' } },
    { name: 'sourceId', label: 'YouTube ID', type: 'text', admin: { position: 'sidebar', readOnly: true } },
  ],
}
