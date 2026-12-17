import type { Field, GlobalConfig } from 'payload'

import { isAdmin, loggedIn } from '../access'
import {
  BASED_COLLECTIONS,
  DEFAULT_CATEGORY_BASE,
  DEFAULT_CUSTOM_STRUCTURE,
  DEFAULT_TAG_BASE,
  normaliseBase,
  normaliseStructure,
  PERMALINKS_SLUG,
  validateBase,
  validateStructure,
} from '../lib/site/permalinks'

const SITE = 'https://kanerika.com'

/** "case-studies" → "case-study", "data-sheets" → "data-sheet" (for the URL examples). */
const singular = (slug: string) => slug.replace(/ies$/, 'y').replace(/(?<!s)s$/, '')

const baseField = (name: string, label: string, defaultValue: string, description: string): Field => ({
  name,
  label,
  type: 'text',
  defaultValue,
  validate: (value: unknown) => validateBase(value),
  hooks: { beforeChange: [({ value }) => normaliseBase(value)] },
  admin: { placeholder: defaultValue, description },
})

/**
 * WordPress Settings > Permalinks. Every URL on the website is built from these values,
 * and the website reads them on each request, so a change applies right away.
 * Old URLs are not redirected automatically: add rules under Tools > Redirects.
 */
export const Permalinks: GlobalConfig = {
  slug: PERMALINKS_SLUG,
  label: 'Permalinks',
  admin: {
    group: 'Settings',
    description:
      'Choose the URL structure of posts, and the bases of category, tag and content type URLs. Changing these changes existing URLs: add redirects (Tools → Redirects) for links people already use.',
  },
  access: {
    read: loggedIn,
    update: isAdmin,
  },
  fields: [
    {
      name: 'structure',
      label: 'Post permalink structure',
      type: 'radio',
      defaultValue: 'custom',
      options: [
        { value: 'day-name', label: `Day and name — ${SITE}/2026/11/20/sample-post/` },
        { value: 'month-name', label: `Month and name — ${SITE}/2026/11/sample-post/` },
        { value: 'numeric', label: `Numeric — ${SITE}/archives/123/` },
        { value: 'post-name', label: `Post name — ${SITE}/sample-post/` },
        { value: 'custom', label: 'Custom Structure' },
      ],
      admin: { layout: 'vertical' },
    },
    {
      name: 'customStructure',
      label: 'Custom Structure',
      type: 'text',
      defaultValue: DEFAULT_CUSTOM_STRUCTURE,
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        siblingData?.structure === 'custom' ? validateStructure(value) : true,
      hooks: { beforeChange: [({ value }) => normaliseStructure(value) || null] },
      admin: {
        placeholder: DEFAULT_CUSTOM_STRUCTURE,
        condition: (_, siblingData) => siblingData?.structure === 'custom',
      },
    },
    {
      name: 'availableTags',
      type: 'ui',
      admin: {
        components: { Field: '/components/admin/PermalinkTags#PermalinkTags' },
      },
    },
    {
      type: 'collapsible',
      label: 'Optional',
      admin: {
        initCollapsed: false,
        description: `If you like, you may enter custom structures for your category and tag URLs here. For example, using "topics" as your category base would make your category links like ${SITE}/topics/uncategorized/. If you leave these blank the defaults (category, tag) will be used.`,
      },
      fields: [
        baseField('categoryBase', 'Category base', DEFAULT_CATEGORY_BASE, `Category archives: ${SITE}/{category base}/{category}/`),
        baseField('tagBase', 'Tag base', DEFAULT_TAG_BASE, `Tag archives: ${SITE}/{tag base}/{tag}/`),
      ],
    },
    {
      name: 'bases',
      label: 'Content type bases',
      type: 'group',
      admin: {
        description: 'The first part of the URL of each content type, e.g. /case-studies/{slug}/.',
      },
      fields: BASED_COLLECTIONS.map((b) =>
        baseField(b.field, b.label, b.default, `${SITE}/${b.default}/sample-${singular(b.collection)}/`),
      ),
    },
  ],
}
