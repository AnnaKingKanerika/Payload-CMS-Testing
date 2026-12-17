import type { CollectionConfig } from 'payload'

import { editorsOrSEO } from '../access'

/** Slug of Tools → 404 Log (also the table the website writes to: not_found_log). */
export const NOT_FOUND_LOG_SLUG = 'not-found-log'

/**
 * Tools → 404 Log, like the 404 log of WordPress's Redirection plugin: addresses visitors opened that
 * have no page. One row per address with a hit counter (no row per visit), written by the website in
 * the background (/next/not-found-hit, src/lib/redirects/notFoundLog.ts). "Create redirect" on a row
 * opens a new redirect with that Old URL filled in. Administrators, editors and the SEO team; nobody types
 * rows in, they can only be deleted (e.g. once a redirect is made).
 */
export const NotFoundLog: CollectionConfig = {
  slug: NOT_FOUND_LOG_SLUG,
  labels: { singular: '404 Entry', plural: '404 Log' },
  admin: {
    group: 'Tools',
    useAsTitle: 'path',
    defaultColumns: ['path', 'hits', 'lastSeen', 'referrer', 'firstSeen', 'createRedirect'],
    listSearchableFields: ['path', 'referrer'],
    description:
      'Addresses on the website that visitors opened but that have no page (404). The most visited first: add a redirect for the ones that should go somewhere, then delete the row. Files, admin and hacking attempts are not logged.',
    pagination: { defaultLimit: 50 },
  },
  defaultSort: '-hits',
  access: {
    read: editorsOrSEO,
    create: () => false,
    update: () => false,
    delete: editorsOrSEO,
  },
  timestamps: true,
  fields: [
    { name: 'path', label: 'URL', type: 'text', required: true, unique: true, index: true, maxLength: 500, admin: { readOnly: true } },
    { name: 'hits', label: 'Hits', type: 'number', defaultValue: 1, index: true, admin: { readOnly: true } },
    {
      name: 'referrer',
      label: 'Last referrer',
      type: 'text',
      maxLength: 500,
      admin: { readOnly: true, description: 'The page that linked here, on the last visit (empty: typed in, a bookmark, or the browser did not say).' },
    },
    { name: 'firstSeen', label: 'First seen', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'lastSeen', label: 'Last seen', type: 'date', index: true, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    {
      // List column: "Create redirect" for this address (src/components/admin/NotFoundActions).
      name: 'createRedirect',
      label: 'Action',
      type: 'ui',
      admin: {
        components: {
          Cell: '/components/admin/NotFoundActions#CreateRedirectCell',
          Field: '/components/admin/NotFoundActions#CreateRedirectField',
        },
      },
    },
  ],
}
