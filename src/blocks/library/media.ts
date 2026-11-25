import type React from 'react'

import { colorField } from '../fields'
import type { RegistryEntry } from '../registry'
import { Audio, File, Video, type AudioProps, type FileProps, type VideoProps } from './media/AudioFileVideo'
import { Cover, MediaText, type CoverProps, type MediaTextProps } from './media/CoverMediaText'
import { Gallery, type GalleryProps } from './media/Gallery'
import { Icon, ICON_OPTIONS, type IconProps } from './media/Icon'
import { Playlist, type PlaylistProps } from './media/Playlist'

/* eslint-disable @typescript-eslint/no-explicit-any */
const C = <P,>(c: React.ComponentType<P>) => c as React.ComponentType<any>

const half = { width: '50%' }
const third = { width: '33%' }
const ALIGN_Y = [
  { label: 'Top', value: 'top' },
  { label: 'Middle', value: 'center' },
  { label: 'Bottom', value: 'bottom' },
]

/**
 * "media" blocks of the block library (WordPress-style inserter). Listed in registry.ts after the
 * built-in entries; icons in media.icons.tsx, styles in media.css. Components: ./media/.
 * Image itself is a built-in entry (registry.ts).
 */
export const MEDIA_BLOCKS: RegistryEntry[] = [
  {
    kind: 'block',
    slug: 'gallery',
    label: 'Gallery',
    icon: 'gallery',
    category: 'media',
    keywords: ['images', 'photos', 'grid', 'lightbox', 'album'],
    Component: C<GalleryProps>(Gallery),
    fields: [
      {
        name: 'images',
        label: 'Images',
        type: 'upload',
        relationTo: 'media',
        hasMany: true,
        required: true,
        filterOptions: { mimeType: { contains: 'image' } },
        admin: { description: 'Drag to reorder. Captions come from each image’s Media details.' },
      },
      {
        type: 'row',
        fields: [
          {
            name: 'columns',
            label: 'Columns',
            type: 'select',
            defaultValue: '3',
            options: ['2', '3', '4'].map((v) => ({ label: v, value: v })),
            admin: third,
          },
          {
            name: 'gap',
            label: 'Space between',
            type: 'select',
            defaultValue: 'medium',
            options: [
              { label: 'None', value: 'none' },
              { label: 'Small', value: 'small' },
              { label: 'Medium', value: 'medium' },
              { label: 'Large', value: 'large' },
            ],
            admin: third,
          },
          { name: 'caption', label: 'Gallery caption', type: 'text', admin: { width: '34%' } },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'crop', label: 'Crop images to the same shape', type: 'checkbox', defaultValue: true, admin: third },
          { name: 'captions', label: 'Show image captions', type: 'checkbox', defaultValue: false, admin: third },
          { name: 'lightbox', label: 'Open large on click (lightbox)', type: 'checkbox', defaultValue: true, admin: { width: '34%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'audio',
    label: 'Audio',
    icon: 'audio',
    category: 'media',
    keywords: ['sound', 'music', 'podcast', 'mp3', 'player'],
    Component: C<AudioProps>(Audio),
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'file',
            label: 'Audio file',
            type: 'upload',
            relationTo: 'media',
            filterOptions: { mimeType: { contains: 'audio' } },
            admin: half,
          },
          { name: 'url', label: 'Or a link to an audio file', type: 'text', admin: { ...half, placeholder: 'https://…/episode.mp3' } },
        ],
      },
      { name: 'caption', label: 'Caption', type: 'text' },
      {
        type: 'row',
        fields: [
          { name: 'autoplay', label: 'Autoplay', type: 'checkbox', admin: half },
          { name: 'loop', label: 'Loop', type: 'checkbox', admin: half },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'cover',
    label: 'Cover',
    icon: 'cover',
    category: 'media',
    keywords: ['banner', 'hero', 'background', 'overlay', 'image text'],
    Component: C<CoverProps>(Cover),
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'image', label: 'Background image', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, admin: half },
          colorField('backgroundColor', 'Background colour (without image)', { width: '50%' }),
        ],
      },
      { name: 'content', label: 'Text', type: 'richText' },
      {
        type: 'collapsible',
        label: 'Layout and colours',
        admin: { initCollapsed: true },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'minHeight', label: 'Minimum height (px)', type: 'number', defaultValue: 400, min: 120, max: 1200, admin: third },
              {
                name: 'contentPosition',
                label: 'Text position',
                type: 'select',
                defaultValue: 'center',
                options: [
                  { label: 'Left', value: 'left' },
                  { label: 'Centre', value: 'center' },
                  { label: 'Right', value: 'right' },
                ],
                admin: third,
              },
              { name: 'verticalAlign', label: 'Vertical position', type: 'select', defaultValue: 'center', options: ALIGN_Y, admin: { width: '34%' } },
            ],
          },
          {
            type: 'row',
            fields: [
              colorField('overlayColor', 'Overlay colour', { width: '33%' }),
              { name: 'overlayOpacity', label: 'Overlay opacity (0–100)', type: 'number', defaultValue: 50, min: 0, max: 100, admin: third },
              colorField('textColor', 'Text colour', { width: '34%' }),
            ],
          },
          { name: 'fixed', label: 'Fixed background (parallax)', type: 'checkbox' },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'file',
    label: 'File',
    icon: 'file',
    category: 'media',
    keywords: ['download', 'pdf', 'document', 'attachment'],
    Component: C<FileProps>(File),
    fields: [
      { name: 'file', label: 'File', type: 'upload', relationTo: 'media', required: true },
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Link text', type: 'text', admin: { width: '40%', placeholder: 'The file’s title' } },
          { name: 'showButton', label: 'Show a Download button', type: 'checkbox', defaultValue: true, admin: { width: '30%' } },
          { name: 'buttonLabel', label: 'Button text', type: 'text', defaultValue: 'Download', admin: { width: '30%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'mediaText',
    label: 'Media & Text',
    icon: 'mediaText',
    category: 'media',
    keywords: ['image text', 'side by side', 'split', 'columns', 'feature'],
    Component: C<MediaTextProps>(MediaText),
    fields: [
      { name: 'media', label: 'Image or video', type: 'upload', relationTo: 'media' },
      { name: 'content', label: 'Text', type: 'richText' },
      {
        type: 'collapsible',
        label: 'Layout',
        admin: { initCollapsed: true },
        fields: [
          {
            type: 'row',
            fields: [
              {
                name: 'position',
                label: 'Media on the',
                type: 'select',
                defaultValue: 'left',
                options: [
                  { label: 'Left', value: 'left' },
                  { label: 'Right', value: 'right' },
                ],
                admin: { width: '25%' },
              },
              {
                name: 'mediaWidth',
                label: 'Media width',
                type: 'select',
                defaultValue: '50',
                options: ['30', '40', '50', '60', '70'].map((v) => ({ label: `${v}%`, value: v })),
                admin: { width: '25%' },
              },
              { name: 'verticalAlign', label: 'Vertical alignment', type: 'select', defaultValue: 'center', options: ALIGN_Y, admin: { width: '25%' } },
              colorField('backgroundColor', 'Background', { width: '25%' }),
            ],
          },
          {
            type: 'row',
            fields: [
              { name: 'crop', label: 'Crop image to fill its side', type: 'checkbox', admin: half },
              { name: 'stackOnMobile', label: 'Stack on mobile', type: 'checkbox', defaultValue: true, admin: half },
            ],
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'playlist',
    label: 'Playlist',
    icon: 'playlist',
    category: 'media',
    keywords: ['audio', 'video', 'tracks', 'podcast', 'episodes'],
    Component: C<PlaylistProps>(Playlist),
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'type',
            label: 'Type',
            type: 'select',
            defaultValue: 'audio',
            options: [
              { label: 'Audio', value: 'audio' },
              { label: 'Video', value: 'video' },
            ],
            admin: third,
          },
          { name: 'showTracklist', label: 'Show the track list', type: 'checkbox', defaultValue: true, admin: third },
          { name: 'showNumbers', label: 'Number the tracks', type: 'checkbox', defaultValue: true, admin: { width: '34%' } },
        ],
      },
      {
        name: 'items',
        label: 'Tracks',
        type: 'array',
        minRows: 1,
        labels: { singular: 'Track', plural: 'Tracks' },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'file', label: 'File', type: 'upload', relationTo: 'media', required: true, admin: half },
              { name: 'title', label: 'Title', type: 'text', admin: { ...half, placeholder: 'The file’s title' } },
            ],
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'video',
    label: 'Video',
    icon: 'video',
    category: 'media',
    keywords: ['movie', 'mp4', 'youtube', 'clip', 'player'],
    Component: C<VideoProps>(Video),
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'file', label: 'Video file', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'video' } }, admin: half },
          {
            name: 'url',
            label: 'Or a link (YouTube or .mp4)',
            type: 'text',
            admin: { ...half, placeholder: 'https://www.youtube.com/watch?v=…', description: 'YouTube loads only when the visitor presses play.' },
          },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'poster', label: 'Poster image', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, admin: half },
          { name: 'caption', label: 'Caption', type: 'text', admin: half },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'controls', label: 'Show controls', type: 'checkbox', defaultValue: true, admin: { width: '25%' } },
          { name: 'autoplay', label: 'Autoplay (muted)', type: 'checkbox', admin: { width: '25%' } },
          { name: 'loop', label: 'Loop', type: 'checkbox', admin: { width: '25%' } },
          { name: 'muted', label: 'Muted', type: 'checkbox', admin: { width: '25%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'icon',
    label: 'Icon',
    icon: 'iconBlock',
    category: 'media',
    keywords: ['symbol', 'glyph', 'pictogram', 'svg'],
    Component: C<IconProps>(Icon),
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'icon', label: 'Icon', type: 'select', defaultValue: 'star', options: ICON_OPTIONS, admin: third },
          { name: 'size', label: 'Size (px)', type: 'number', defaultValue: 48, min: 16, max: 256, admin: third },
          {
            name: 'align',
            label: 'Alignment',
            type: 'select',
            defaultValue: 'left',
            options: [
              { label: 'Left', value: 'left' },
              { label: 'Centre', value: 'center' },
              { label: 'Right', value: 'right' },
            ],
            admin: { width: '34%' },
          },
        ],
      },
      {
        type: 'row',
        fields: [
          colorField('color', 'Icon colour', { width: '33%' }),
          {
            name: 'shape',
            label: 'Background shape',
            type: 'select',
            defaultValue: 'none',
            options: [
              { label: 'None', value: 'none' },
              { label: 'Circle', value: 'circle' },
              { label: 'Rounded square', value: 'rounded' },
            ],
            admin: third,
          },
          colorField('backgroundColor', 'Shape colour', { width: '34%' }),
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Label (screen readers)', type: 'text', admin: { width: '40%', description: 'Empty: the icon is decorative.' } },
          { name: 'url', label: 'Link', type: 'text', admin: { width: '45%' } },
          { name: 'newTab', label: 'New tab', type: 'checkbox', admin: { width: '15%' } },
        ],
      },
    ],
  },
]
