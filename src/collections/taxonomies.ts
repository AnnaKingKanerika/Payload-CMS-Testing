import type { CollectionConfig, CollectionSlug } from 'payload'

import { editorsOnly, loggedIn } from '../access'
import { slugField } from 'payload'
import { wpIdField } from '../fields/shared'
import { withSlugRules } from '../hooks/slug'
import { toSlug } from '../lib/slug'
import { forgetCategory, forgetStatus, rememberCategory, rememberStatus } from '../lib/admin/locationRules'

type TaxonomyArgs = {
  slug: string
  singular: string
  plural: string
  hierarchical: boolean
  description: string
}

/** A WordPress taxonomy as a Payload collection: name, slug, description, optional parent. */
const createTaxonomy = ({
  slug,
  singular,
  plural,
  hierarchical,
  description,
}: TaxonomyArgs): CollectionConfig => ({
  slug,
  labels: { singular, plural },
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomies',
    defaultColumns: ['name', 'slug', 'description', ...(hierarchical ? ['parent'] : [])],
    listSearchableFields: ['name', 'slug', 'description'],
    pagination: { defaultLimit: 20 },
    description,
  },
  access: {
    read: () => true,
    // WordPress: anyone who can write a post can add a new tag; categories and the other
    // hierarchical taxonomies stay with editors.
    create: slug === 'tags' ? loggedIn : editorsOnly,
    update: editorsOnly,
    delete: editorsOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    // The slug is made from the name when the term is created, then stays (it is in the term's URL);
    // a used slug gets -2, -3... as in WordPress.
    slugField({
      useAsSlug: 'name',
      position: 'sidebar',
      slugify: ({ valueToSlugify }) => (typeof valueToSlugify === 'string' ? toSlug(valueToSlugify) : undefined),
      overrides: (row) => withSlugRules(row, { useAsSlug: 'name', generateOnUpdate: false }),
    }),
    { name: 'description', type: 'textarea' },
    ...(hierarchical
      ? [
          {
            name: 'parent',
            type: 'relationship' as const,
            relationTo: slug as CollectionSlug,
            admin: { position: 'sidebar' as const },
          },
        ]
      : []),
    wpIdField,
  ],
})

const categoryBase = createTaxonomy({
  slug: 'categories',
  singular: 'Category',
  plural: 'Categories',
  hierarchical: true,
  description: 'Taxonomy: category',
})

export const Categories: CollectionConfig = {
  ...categoryBase,
  admin: { ...categoryBase.admin, defaultColumns: ['name', 'slug', 'description', 'parent', 'listingPage'] },
  fields: [
    ...categoryBase.fields,
    // "View listing page" button when a listing page template uses this category (no database column).
    {
      name: 'listingPage',
      label: 'Listing page',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '/components/admin/CategoryListingLink#ListingField',
          Cell: '/components/admin/CategoryListingLink#ListingCell',
        },
      },
    },
  ],
  // Keeps the category list used by the ACF location rules (inCategory) up to date.
  hooks: { afterChange: [rememberCategory], afterDelete: [forgetCategory] },
}

export const Tags = createTaxonomy({
  slug: 'tags',
  singular: 'Tag',
  plural: 'Tags',
  hierarchical: false,
  description: 'Taxonomy: tag',
})

export const Domains = createTaxonomy({
  slug: 'domains',
  singular: 'Domain',
  plural: 'Domains',
  hierarchical: true,
  description: 'Taxonomy: domain',
})

export const Industries = createTaxonomy({
  slug: 'industries',
  singular: 'Industry',
  plural: 'Industries',
  hierarchical: true,
  description: 'Taxonomy: industry',
})

export const Services = createTaxonomy({
  slug: 'services',
  singular: 'Service',
  plural: 'Services',
  hierarchical: true,
  description: 'Taxonomy: service',
})

const webinarStatusTaxonomy = createTaxonomy({
  slug: 'webinar-statuses',
  singular: 'Webinar Status',
  plural: 'Webinar Statuses',
  hierarchical: true,
  description: 'Taxonomy: webinar status',
})

/** Keeps the status list used by hasWebinarStatus (e.g. the Microsoft Webinar URL field) up to date. */
export const WebinarStatuses: CollectionConfig = {
  ...webinarStatusTaxonomy,
  hooks: {
    ...webinarStatusTaxonomy.hooks,
    afterChange: [...(webinarStatusTaxonomy.hooks?.afterChange ?? []), rememberStatus],
    afterDelete: [...(webinarStatusTaxonomy.hooks?.afterDelete ?? []), forgetStatus],
  },
}

export const taxonomyCollections = [Categories, Tags, Domains, Industries, Services, WebinarStatuses]
