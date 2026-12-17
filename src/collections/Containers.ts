import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'

import { editorsOnly } from '../access'
import { withSlugRules } from '../hooks/slug'
import { toSlug } from '../lib/slug'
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
  // Edits are saved as a draft first ("Save Draft"), and only "Publish" changes the pages that
  // show the container; every save is kept so an older version can be restored. Deleting moves it
  // to the Trash first (restorable), like WordPress.
  versions: { drafts: true, maxPerDoc: 30 },
  trash: true,
  fields: [
    { name: 'title', type: 'text', required: true },
    // Templates load containers by slug: it is made from the title when the container is created
    // and then stays fixed (renaming the title no longer changes it). Edit it by hand if needed.
    slugField({
      useAsSlug: 'title',
      position: 'sidebar',
      slugify: ({ valueToSlugify }) => (typeof valueToSlugify === 'string' ? toSlug(valueToSlugify) : undefined),
      overrides: (row) => withSlugRules(row, { useAsSlug: 'title', generateOnUpdate: false }),
    }),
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
