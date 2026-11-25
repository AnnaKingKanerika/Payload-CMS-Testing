import type React from 'react'

import { colorField } from '../fields'
import type { RegistryEntry } from '../registry'
import {
  ArchivesPreview,
  CalendarPreview,
  CategoriesListPreview,
  LatestPostsPreview,
  PageListPreview,
  RssPreview,
  TagCloudPreview,
  TermsListPreview,
} from '../widgets/previews'
import { CustomHtmlPreview, SearchBlock, ShortcodePreview, SocialIconsBlock, SOCIAL_PLATFORMS } from '../widgets/static'

/**
 * "widgets" blocks of the block library (WordPress-style inserter). Listed in registry.ts after the
 * built-in entries; icons in widgets.icons.tsx, styles in widgets.css.
 *
 * Widgets that list the site's content (latest posts, archives, terms, pages, RSS) are drawn on the
 * website by src/components/site/widgets (RichText.tsx); their Component here is the editor view.
 * Not included: Latest Comments (the site has no comments) and Complianz's Legal document /
 * Consent Area (WordPress plugin blocks).
 */

const title = (defaultValue: string) => ({ name: 'title', label: 'Heading', type: 'text' as const, defaultValue, admin: { description: 'Shown above the widget. Leave empty for none.' } })
const check = (name: string, label: string, defaultValue = false, width = '25%') => ({ name, label, type: 'checkbox' as const, defaultValue, admin: { width } })

const TAXONOMIES = [
  { label: 'Categories', value: 'categories' },
  { label: 'Tags', value: 'tags' },
  { label: 'Industries', value: 'industries' },
  { label: 'Services', value: 'services' },
  { label: 'Domains', value: 'domains' },
]

/* eslint-disable @typescript-eslint/no-explicit-any */
const C = (c: unknown) => c as React.ComponentType<any>

export const WIDGETS_BLOCKS: RegistryEntry[] = [
  {
    kind: 'block',
    slug: 'archives',
    label: 'Archives',
    icon: 'archives',
    category: 'widgets',
    keywords: ['archive', 'months', 'years', 'history', 'dates'],
    Component: C(ArchivesPreview),
    fields: [
      title('Archives'),
      {
        type: 'row',
        fields: [
          {
            name: 'type',
            label: 'Group by',
            type: 'select',
            defaultValue: 'monthly',
            options: [
              { label: 'Month', value: 'monthly' },
              { label: 'Year', value: 'yearly' },
            ],
            admin: { width: '40%' },
          },
          { name: 'limit', label: 'How many', type: 'number', defaultValue: 12, min: 1, max: 60, admin: { width: '30%' } },
          check('showCount', 'Show post counts', false, '30%'),
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'calendar',
    label: 'Calendar',
    icon: 'calendar',
    category: 'widgets',
    keywords: ['date', 'month', 'posts', 'days'],
    Component: C(CalendarPreview),
    fields: [
      title(''),
      {
        name: 'month',
        label: 'Month shown',
        type: 'select',
        defaultValue: 'latest',
        options: [
          { label: 'The latest month with posts', value: 'latest' },
          { label: 'This month', value: 'current' },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'termsList',
    label: 'Terms List',
    icon: 'termsList',
    category: 'widgets',
    keywords: ['taxonomy', 'tags', 'industries', 'services', 'domains', 'list'],
    Component: C(TermsListPreview),
    fields: [
      title(''),
      { name: 'taxonomy', label: 'Taxonomy', type: 'select', defaultValue: 'tags', options: TAXONOMIES },
      {
        type: 'row',
        fields: [check('showCount', 'Show post counts'), check('hierarchical', 'Show hierarchy'), check('hideEmpty', 'Hide empty', true), check('dropdown', 'As dropdown')],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'categoriesList',
    label: 'Categories List',
    icon: 'categoriesList',
    category: 'widgets',
    keywords: ['categories', 'taxonomy', 'list', 'dropdown'],
    Component: C(CategoriesListPreview),
    fields: [
      title('Categories'),
      {
        type: 'row',
        fields: [check('showCount', 'Show post counts'), check('hierarchical', 'Show hierarchy', true), check('hideEmpty', 'Hide empty', true), check('dropdown', 'As dropdown')],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'customHtml',
    label: 'Custom HTML',
    icon: 'customHtml',
    category: 'widgets',
    keywords: ['html', 'code', 'css', 'embed', 'script', 'raw', 'iframe', 'style'],
    Component: C(CustomHtmlPreview),
    fields: [
      {
        name: 'html',
        label: 'HTML',
        type: 'code',
        admin: {
          language: 'html',
          description: 'Shown on the website as written. CSS can go in a <style> tag. Paste code here, not into the text editor.',
        },
      },
      {
        name: 'allowScripts',
        label: 'Allow scripts',
        type: 'checkbox',
        defaultValue: false,
        admin: { description: 'Off: <script> tags, onclick="…" style attributes and javascript: links are removed on the website.' },
      },
    ],
  },
  {
    kind: 'block',
    slug: 'latestPosts',
    label: 'Latest Posts',
    icon: 'latestPosts',
    category: 'widgets',
    keywords: ['recent', 'posts', 'blog', 'news', 'feed', 'list', 'grid'],
    Component: C(LatestPostsPreview),
    fields: [
      title(''),
      {
        type: 'row',
        fields: [
          { name: 'count', label: 'Number of posts', type: 'number', defaultValue: 5, min: 1, max: 24, admin: { width: '34%' } },
          {
            name: 'layout',
            label: 'Layout',
            type: 'select',
            defaultValue: 'list',
            options: [
              { label: 'List', value: 'list' },
              { label: 'Grid', value: 'grid' },
            ],
            admin: { width: '33%' },
          },
          { name: 'columns', label: 'Grid columns', type: 'number', defaultValue: 3, min: 2, max: 4, admin: { width: '33%' } },
        ],
      },
      {
        name: 'categories',
        label: 'Only from these categories',
        type: 'relationship',
        relationTo: 'categories',
        hasMany: true,
        admin: { description: 'Empty: all posts.' },
      },
      { type: 'row', fields: [check('showImage', 'Featured image', false, '33%'), check('showDate', 'Date', true, '33%'), check('showExcerpt', 'Excerpt', false, '34%')] },
    ],
  },
  {
    kind: 'block',
    slug: 'pageList',
    label: 'Page List',
    icon: 'pageList',
    category: 'widgets',
    keywords: ['pages', 'menu', 'sitemap', 'children', 'sub pages'],
    Component: C(PageListPreview),
    fields: [
      title(''),
      {
        type: 'row',
        fields: [
          {
            name: 'parent',
            label: 'Sub-pages of',
            type: 'relationship',
            relationTo: 'pages',
            admin: { width: '70%', description: 'Empty: all published pages.' },
          },
          { name: 'depth', label: 'Levels', type: 'number', defaultValue: 2, min: 1, max: 3, admin: { width: '30%' } },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'rss',
    label: 'RSS',
    icon: 'rss',
    category: 'widgets',
    keywords: ['feed', 'atom', 'news', 'external', 'blog'],
    Component: C(RssPreview),
    fields: [
      title(''),
      { name: 'url', label: 'Feed address', type: 'text', required: true, admin: { placeholder: 'https://example.com/feed/' } },
      {
        type: 'row',
        fields: [
          { name: 'count', label: 'Items', type: 'number', defaultValue: 5, min: 1, max: 20, admin: { width: '25%' } },
          check('showDate', 'Dates', true),
          check('showExcerpt', 'Summaries', false),
          check('newTab', 'Open in new tab', true),
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'search',
    label: 'Search',
    icon: 'search',
    category: 'widgets',
    keywords: ['find', 'search box', 'form'],
    Component: C(SearchBlock),
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'label', label: 'Label', type: 'text', defaultValue: 'Search', admin: { width: '50%' } },
          { name: 'showLabel', label: 'Show the label', type: 'checkbox', defaultValue: false, admin: { width: '50%' } },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'placeholder', label: 'Placeholder', type: 'text', defaultValue: 'Search…', admin: { width: '34%' } },
          { name: 'buttonText', label: 'Button text', type: 'text', defaultValue: 'Search', admin: { width: '33%' } },
          {
            name: 'buttonPosition',
            label: 'Button',
            type: 'select',
            defaultValue: 'outside',
            options: [
              { label: 'Beside the box', value: 'outside' },
              { label: 'Inside the box', value: 'inside' },
              { label: 'No button', value: 'none' },
            ],
            admin: { width: '33%' },
          },
        ],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'shortcode',
    label: 'Shortcode',
    icon: 'shortcode',
    category: 'widgets',
    keywords: ['shortcode', '[', 'speakers', 'faq'],
    Component: C(ShortcodePreview),
    fields: [
      {
        name: 'code',
        label: 'Shortcode',
        type: 'text',
        required: true,
        admin: { placeholder: '[webinar_speakers]', description: 'Known here: [webinar_speakers] (webinars). Other WordPress shortcodes show nothing.' },
      },
    ],
  },
  {
    kind: 'block',
    slug: 'socialIcons',
    label: 'Social Icons',
    icon: 'socialIcons',
    category: 'widgets',
    keywords: ['social', 'linkedin', 'twitter', 'x', 'facebook', 'instagram', 'youtube', 'follow'],
    Component: C(SocialIconsBlock),
    fields: [
      {
        name: 'links',
        label: 'Links',
        type: 'array',
        labels: { singular: 'Link', plural: 'Links' },
        admin: { description: 'Empty: the footer’s social links are used.' },
        fields: [
          {
            type: 'row',
            fields: [
              { name: 'platform', label: 'Network', type: 'select', required: true, options: SOCIAL_PLATFORMS, admin: { width: '35%' } },
              { name: 'url', label: 'Profile link', type: 'text', required: true, admin: { width: '65%' } },
            ],
          },
        ],
      },
      {
        type: 'row',
        fields: [
          {
            name: 'style',
            label: 'Style',
            type: 'select',
            defaultValue: 'filled',
            options: [
              { label: 'Filled circles', value: 'filled' },
              { label: 'Outlined circles', value: 'outline' },
              { label: 'Icons only', value: 'plain' },
            ],
            admin: { width: '34%' },
          },
          {
            name: 'size',
            label: 'Size',
            type: 'select',
            defaultValue: 'medium',
            options: [
              { label: 'Small', value: 'small' },
              { label: 'Medium', value: 'medium' },
              { label: 'Large', value: 'large' },
            ],
            admin: { width: '33%' },
          },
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
            admin: { width: '33%' },
          },
        ],
      },
      {
        type: 'row',
        fields: [colorField('iconColor', 'Icon colour', { width: '40%' }), colorField('backgroundColor', 'Circle colour', { width: '40%' }), check('newTab', 'New tab', true, '20%')],
      },
    ],
  },
  {
    kind: 'block',
    slug: 'tagCloud',
    label: 'Tag Cloud',
    icon: 'tagCloud',
    category: 'widgets',
    keywords: ['tags', 'cloud', 'keywords', 'taxonomy'],
    Component: C(TagCloudPreview),
    fields: [
      title(''),
      {
        type: 'row',
        fields: [
          {
            name: 'taxonomy',
            label: 'Taxonomy',
            type: 'select',
            defaultValue: 'tags',
            options: [
              { label: 'Tags', value: 'tags' },
              { label: 'Categories', value: 'categories' },
            ],
            admin: { width: '40%' },
          },
          { name: 'limit', label: 'How many', type: 'number', defaultValue: 30, min: 1, max: 100, admin: { width: '30%' } },
          check('showCount', 'Show post counts', false, '30%'),
        ],
      },
    ],
  },
]
