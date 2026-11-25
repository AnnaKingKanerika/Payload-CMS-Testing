import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'

import { editorsOnly } from '../access'
import { sectionBlocks } from '../sections/blocks'

/**
 * Reusable Containers: a section (or a few) built once and shown on many pages, posts and
 * templates, e.g. the "Let’s Transform Your Business" Get Started form. Pages add one with the
 * "Container" section; the post / listing templates show theirs by its slug. One edit here
 * updates every page that uses it.
 */
export const Containers: CollectionConfig = {
  slug: 'containers',
  // Short table names: the sections' nested tables must stay under Postgres's 63 characters.
  dbName: 'rc',
  labels: { singular: 'Reusable Container', plural: 'Reusable Containers' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'updatedAt'],
    group: 'Manage',
    description: 'Sections used on many pages. Editing one here updates every page that shows it.',
  },
  access: {
    read: () => true,
    create: editorsOnly,
    update: editorsOnly,
    delete: editorsOnly,
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      ...slugField({ useAsSlug: 'title', position: 'sidebar' }),
    },
    {
      name: 'usedOn',
      label: 'Used on',
      type: 'textarea',
      admin: { position: 'sidebar', description: 'Notes for editors: where this container is shown.' },
    },
    {
      name: 'sections',
      label: 'Sections',
      type: 'blocks',
      blocks: sectionBlocks,
      labels: { singular: 'Section', plural: 'Sections' },
      admin: { initCollapsed: false },
    },
  ],
}
