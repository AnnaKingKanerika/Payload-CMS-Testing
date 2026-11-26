import type { GlobalConfig } from 'payload'

import { editorsOrSEO } from '../access'

export const SEO_SETTINGS_SLUG = 'seo-settings'

/** Defaults used when a setting is empty (and before the settings are first saved). */
export const SEO_DEFAULTS = {
  siteName: 'Kanerika',
  separator: '|',
  twitterHandle: '@kanerikaSoft',
} as const

/**
 * SEO plugin settings (Plugins → SEO Settings), like Yoast's "Search Appearance": the site name and
 * separator in every page title, the fallback description and share image, the X (Twitter) handle,
 * and a switch that hides the whole site from search engines (for a test site).
 * Per-page values are in each page's SEO box; these are only the defaults.
 */
export const SeoSettings: GlobalConfig = {
  slug: SEO_SETTINGS_SLUG,
  label: 'SEO Settings',
  admin: {
    group: 'Plugins',
    description: 'Site-wide SEO defaults. Each post or page can override them in its own SEO box.',
  },
  access: { read: () => true, update: editorsOrSEO },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'siteName',
          label: 'Site name',
          type: 'text',
          defaultValue: SEO_DEFAULTS.siteName,
          admin: { width: '50%', description: 'Added after every page title, e.g. "About us | Kanerika".' },
        },
        {
          name: 'separator',
          label: 'Title separator',
          type: 'select',
          defaultValue: SEO_DEFAULTS.separator,
          options: ['|', '-', '–', '—', '·', '•', '»', '/'].map((s) => ({ label: s, value: s })),
          admin: { width: '25%' },
        },
        {
          name: 'twitterHandle',
          label: 'X (Twitter) handle',
          type: 'text',
          defaultValue: SEO_DEFAULTS.twitterHandle,
          admin: { width: '25%' },
        },
      ],
    },
    {
      name: 'defaultDescription',
      label: 'Default meta description',
      type: 'textarea',
      admin: { description: 'Used when a page has no meta description and no excerpt.' },
    },
    {
      name: 'defaultImage',
      label: 'Default share image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Shown when a link is shared and the page has no SEO image or featured image (1200×630 works best).' },
    },
    {
      name: 'noindexSite',
      label: 'Discourage search engines from indexing this site',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        // Moved to Settings > General ("Search engine visibility"), where WordPress has it.
        hidden: true,
        description: 'Like WordPress’s "Search engine visibility": every page gets noindex, nofollow. Use on a test or staging site only.',
      },
    },
  ],
}
