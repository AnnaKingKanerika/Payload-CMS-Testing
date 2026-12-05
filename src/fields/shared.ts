import { contentEditor, pageEditor } from '../lexical/editor'
import type { CollectionSlug, Field, UploadField } from 'payload'
import { slugField } from 'payload'

import { toSlug } from '../lib/slug'

/** WordPress post/term ID, kept for traceability and re-runnable imports. */
export const wpIdField: Field = {
  name: 'wpId',
  label: 'Post ID',
  type: 'number',
  index: true,
  admin: { position: 'sidebar', readOnly: true },
}

export const titleField: Field = { name: 'title', type: 'text', required: true }

export const slug = (opts: { unique?: boolean } = {}) =>
  slugField({
    useAsSlug: 'title',
    position: 'sidebar',
    disableUnique: opts.unique === false,
    // Payload's own slugify keeps every separator ("a - b" -> "a---b"); ours collapses them.
    slugify: ({ valueToSlugify }) => (typeof valueToSlugify === 'string' ? toSlug(valueToSlugify) : undefined),
    // The sidebar shows the slug on one line with "Edit"; it is edited in a popup (SlugField).
    overrides: (row) => {
      for (const f of row.fields) {
        if ('name' in f && f.name === 'slug' && f.type === 'text') {
          f.admin = { ...f.admin, components: { ...f.admin?.components, Field: '/components/admin/SlugField#SlugField' } }
        }
      }
      return row
    },
  })

export const contentField: Field = {
  name: 'content',
  label: 'Content',
  type: 'richText',
  // Default features + the block library (src/lexical/editor.ts).
  editor: contentEditor,
}

/** Pages' content: the same editor with the Elementor layout blocks (migrated pages). */
export const pageContentField: Field = { ...contentField, editor: pageEditor } as Field

export const excerptField: Field = { name: 'excerpt', type: 'textarea' }

export const featuredImageField: Field = {
  name: 'featuredImage',
  label: 'Featured Image',
  type: 'upload',
  relationTo: 'media',
}

export const authorField: Field = {
  name: 'author',
  type: 'relationship',
  relationTo: 'users',
  admin: { position: 'sidebar' },
  defaultValue: ({ user }) => user?.id,
}

export const publishedAtField: Field = {
  name: 'publishedAt',
  label: 'Published Date',
  type: 'date',
  admin: {
    position: 'sidebar',
    date: { pickerAppearance: 'dayAndTime' },
    description: 'In your time zone (the lists show the same time, labelled). Set automatically when first published.',
  },
}

/** WordPress taxonomies a post type uses, in WordPress's names. */
export type Taxonomy =
  | 'categories'
  | 'tags'
  | 'domains'
  | 'industries'
  | 'services'
  | 'webinar-statuses'

const taxonomyLabels: Record<Taxonomy, string> = {
  categories: 'Categories',
  tags: 'Tags',
  domains: 'Domains',
  industries: 'Industries',
  services: 'Services',
  'webinar-statuses': 'Webinar Status',
}

const taxonomyFieldNames: Record<Taxonomy, string> = {
  categories: 'categories',
  tags: 'tags',
  domains: 'domains',
  industries: 'industries',
  services: 'services',
  'webinar-statuses': 'webinarStatus',
}

/** Field name, label and collection of each taxonomy, for list columns and filters. */
export const taxonomyColumns = (taxonomies: Taxonomy[]) =>
  taxonomies.map((t) => ({ field: taxonomyFieldNames[t], label: taxonomyLabels[t], relationTo: t as string }))

export const taxonomyFields = (taxonomies: Taxonomy[]): Field[] =>
  taxonomies.flatMap((t): Field[] => [
    {
      name: taxonomyFieldNames[t],
      label: taxonomyLabels[t],
      type: 'relationship',
      relationTo: t as CollectionSlug,
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    // Tags: "Choose from the most used tags" right under the field (src/components/admin/TagSuggestions).
    ...(t === 'tags' && taxonomyFieldNames[t] === 'tags'
      ? [{ name: 'tagSuggestions', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/TagSuggestions#TagSuggestions' } } } as Field]
      : []),
  ])

/** ACF wysiwyg -> rich text. */
export const wysiwyg = (name: string, label: string): Field => ({ name, label, type: 'richText' })

/** ACF image / file -> upload to media. */
export const image = (name: string, label: string): UploadField => ({
  name,
  label,
  type: 'upload',
  relationTo: 'media',
})
