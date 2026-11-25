import type { Block } from 'payload'

import { mediaField } from '../fields'

/**
 * Page banner: breadcrumbs (Home › page), then a rounded image banner with the page title (h1)
 * and a line of text at the bottom. kanerika.com: "Write For Us" (submit-guest-blog).
 */
export const PageBanner: Block = {
  slug: 'pageBanner',
  labels: { singular: 'Page Banner', plural: 'Page Banners' },
  interfaceName: 'PageBannerSection',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'crumbLabel',
          label: 'Breadcrumb text',
          type: 'text',
          admin: { width: '40%', description: 'Last breadcrumb (after “Home”). Empty: no breadcrumbs.' },
        },
        { name: 'title', label: 'Title (h1)', type: 'text', required: true, admin: { width: '60%' } },
      ],
    },
    { name: 'text', label: 'Text', type: 'textarea', admin: { rows: 2 } },
    {
      type: 'row',
      fields: [
        mediaField('image', 'Background image', { admin: { width: '50%' } }),
        mediaField('imageMobile', 'Background image (mobile)', { admin: { width: '50%', description: 'Optional: a different image on phones.' } }),
      ],
    },
  ],
}
