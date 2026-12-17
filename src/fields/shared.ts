import { contentEditor, pageEditor } from '../lexical/editor'
import type { CollectionSlug, Field, FieldHook, UploadField } from 'payload'
import { slugField } from 'payload'

import { hasRole, type Role } from '../access'
import { authorOnDuplicate, clearOnDuplicate } from '../hooks/duplicate'
import { withSlugRules } from '../hooks/slug'
import { toSlug } from '../lib/slug'

/** WordPress post/term ID, kept for traceability and re-runnable imports. */
export const wpIdField: Field = {
  name: 'wpId',
  label: 'Post ID',
  type: 'number',
  index: true,
  admin: { position: 'sidebar', readOnly: true },
  // A duplicate is a new document, not the WordPress post.
  hooks: { beforeDuplicate: [clearOnDuplicate] },
}

export const titleField: Field = { name: 'title', type: 'text', required: true }

/**
 * unique: false is for Pages, whose full path (parent + slug) is unique: there a slug only has to
 * be unique among pages with the same parent. Either way a used slug gets -2, -3... (WordPress).
 */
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
      return withSlugRules(row, { useAsSlug: 'title', scope: opts.unique === false ? 'parent' : 'collection' })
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

const isEditor = (user: unknown) => hasRole(user as { role?: Role | null } | null, 'administrator', 'editor')

/** Authors (and the SEO team) always create as themselves; only admins and editors pick someone else. */
const ownAuthorOnCreate: FieldHook = ({ operation, req, value }) => {
  const user = req.user as { id?: number | string; collection?: string } | null
  if (operation === 'create' && user?.id != null && user.collection === 'users' && !isEditor(user)) return user.id
  return value
}

export const authorField: Field = {
  name: 'author',
  type: 'relationship',
  relationTo: 'users',
  admin: { position: 'sidebar' },
  defaultValue: ({ user }) => user?.id,
  // WordPress: only editors and administrators can change a post's author.
  access: { update: ({ req }) => isEditor(req.user) },
  hooks: { beforeChange: [ownAuthorOnCreate], beforeDuplicate: [authorOnDuplicate] },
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
  // A duplicate gets its date when it is published.
  hooks: { beforeDuplicate: [clearOnDuplicate] },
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
