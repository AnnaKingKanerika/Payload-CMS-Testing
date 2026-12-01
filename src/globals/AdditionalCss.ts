import type { GlobalConfig } from 'payload'

import { isAdmin, loggedIn } from '../access'

export const ADDITIONAL_CSS_SLUG = 'additional-css'

/**
 * Appearance > Additional CSS (WordPress: Customize → Additional CSS): site-wide CSS added at the
 * end of every page, after all other styles, so it can adjust anything. Applies on the next page
 * load; earlier versions can be restored from the Versions tab.
 */
export const AdditionalCss: GlobalConfig = {
  slug: ADDITIONAL_CSS_SLUG,
  label: 'Additional CSS',
  admin: {
    group: 'Appearance',
    description:
      'CSS added to every page of the site, after all other styles (like WordPress → Customize → Additional CSS). Changes show on the next page load. Earlier versions are in the Versions tab.',
  },
  access: {
    read: loggedIn,
    update: isAdmin,
  },
  versions: { max: 50 },
  fields: [
    {
      name: 'css',
      label: 'CSS',
      type: 'code',
      admin: {
        language: 'css',
        editorOptions: { minimap: { enabled: false }, wordWrap: 'on', fontSize: 13 },
        description: 'Plain CSS, e.g. .grad-text { color: #8C48FF; }. Pages migrated from Elementor keep their classes (elementor-element-…), so rules for them work as on WordPress.',
      },
    },
  ],
}
