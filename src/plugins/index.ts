import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { importExportPlugin } from '@payloadcms/plugin-import-export'
import type { CollectionBeforeChangeHook, CollectionConfig, CollectionSlug, Field } from 'payload'

import { editorsOnly, editorsOrSEO, loggedIn } from '../access'
import { notifyOnSubmission } from '../lib/email/notify'

/**
 * Payload's official plugins, set up for the Kanerika CMS. They all appear in the admin under
 * Plugins (src/components/admin/Nav/menu.ts); Plugins → Installed Plugins lists them.
 * SEO and Redirects are configured in payload.config.ts (they existed before this file).
 */

/** Admin group of every plugin screen. */
export const PLUGINS_GROUP = 'Plugins'

/** Admin group of the forms (sidebar: Payload Form → All Forms, Create a Form, Submissions). */
export const FORMS_GROUP = 'Payload Form'

/**
 * Slug of every form's entries (Payload Form → Submissions): Form Builder forms and the site's own
 * forms (Get Started, Newsletter, downloads, Request, Webinar; src/lib/forms/saveEntry.ts).
 */
export const FORM_ENTRIES_SLUG = 'form-entries'

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

/** Name and email of an entry, copied from its answers so the Submissions list can show and search them. */
const fillNameAndEmail: CollectionBeforeChangeHook = ({ data, operation }) => {
  if (operation !== 'create') return data
  const answers = (data.submissionData ?? []) as { field?: string; value?: string }[]
  const find = (test: (field: string, value: string) => boolean) =>
    answers.find((a) => a.field && typeof a.value === 'string' && test(a.field.toLowerCase(), a.value))?.value
  data.name ??= find((f) => ['name', 'fullname', 'full-name', 'full_name', 'your-name', 'yourname'].includes(f)) ?? find((f) => f.includes('name'))
  data.email ??= find((f, v) => f.includes('email') && isEmail(v)) ?? find((_, v) => isEmail(v))
  return data
}

/** What happened after a submission: notification emails, import (src/lib/email/notify.ts logAction). */
const actionsLogField: Field = { name: 'actionsLog', label: 'Actions Log', type: 'json', admin: { readOnly: true } }

/** Keeps a field (and its data) but does not draw it on the edit screen. */
// (A CSS class, not admin.condition: a condition would also make required fields optional in the database.)
const notInEditView = (field: Field): Field =>
  ({ ...field, admin: { ...(field.admin ?? {}), className: [(field.admin as { className?: string } | undefined)?.className, 'kc-sub-hidden'].filter(Boolean).join(' ') } }) as Field

/** Extra columns of an entry: who sent it, from which page, and the visit's campaign tracking. */
const entryFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'name', label: 'Name', type: 'text', admin: { width: '50%', readOnly: true } },
      { name: 'email', label: 'Email', type: 'email', admin: { width: '50%', readOnly: true } },
    ],
  },
  {
    type: 'row',
    fields: [
      { name: 'page', label: 'Page title', type: 'text', admin: { width: '50%', readOnly: true } },
      { name: 'pageUrl', label: 'Page URL', type: 'text', admin: { width: '50%', readOnly: true } },
    ],
  },
  {
    // The Elementor forms' hidden fields: where the visitor came from (ads / campaigns).
    name: 'tracking',
    label: 'Campaign tracking (UTM / GCLID)',
    type: 'group',
    admin: { readOnly: true },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'utm_source', label: 'UTM Source', type: 'text', admin: { width: '33%' } },
          { name: 'utm_medium', label: 'UTM Medium', type: 'text', admin: { width: '33%' } },
          { name: 'utm_campaign', label: 'UTM Campaign', type: 'text', admin: { width: '34%' } },
        ],
      },
      {
        type: 'row',
        fields: [
          { name: 'utm_term', label: 'UTM Term', type: 'text', admin: { width: '33%' } },
          { name: 'utm_content', label: 'UTM Content', type: 'text', admin: { width: '33%' } },
          { name: 'gclid', label: 'GCLID', type: 'text', admin: { width: '34%' } },
        ],
      },
    ],
  },
]

const inPluginsGroup = (collection: CollectionConfig, access: CollectionConfig['access']): CollectionConfig => ({
  ...collection,
  admin: { ...collection.admin, group: PLUGINS_GROUP },
  access: { ...collection.access, ...access },
})

/**
 * Form Builder: editors build forms (Payload Form → All Forms) and place them in a post or page with the
 * "Form" block. Visitors' answers are saved in Payload Form → Submissions, and the form's emails are
 * sent with the site's email settings (once SMTP is set up).
 */
export const formBuilder = formBuilderPlugin({
  // A form's own emails (All Forms → Emails): none for bulk imports (context.skipNotify).
  beforeEmail: (emails, { req }) => (req.context?.skipNotify ? [] : emails),
  fields: {
    text: true,
    textarea: true,
    email: true,
    number: true,
    select: true,
    radio: true,
    checkbox: true,
    date: true,
    country: true,
    state: true,
    message: true,
    payment: false,
    // File uploads need a storage collection of their own: off for now.
    upload: false,
  },
  // A form can send visitors to one of these after submitting (or to a custom URL).
  redirectRelationships: ['pages', 'posts'],
  formOverrides: {
    admin: {
      group: FORMS_GROUP,
      defaultColumns: ['title', 'updatedAt'],
      // "How to use forms" guide popup: on All Forms and on a form's edit screen.
      components: {
        beforeList: [{ path: '/components/admin/HelpGuide#HelpGuide', clientProps: { topic: 'forms' } }],
        edit: { beforeDocumentControls: [{ path: '/components/admin/HelpGuide#HelpGuide', clientProps: { topic: 'forms' } }] },
      },
    },
    // Read: the website draws the form for every visitor.
    access: { read: () => true, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  },
  formSubmissionOverrides: {
    slug: FORM_ENTRIES_SLUG,
    labels: { singular: 'Submission', plural: 'Submissions' },
    admin: {
      group: FORMS_GROUP,
      useAsTitle: 'name',
      defaultColumns: ['name', 'email', 'form', 'page', 'createdAt'],
      listSearchableFields: ['name', 'email', 'page'],
      description: 'Answers sent from every form on the website. They are saved by the website, not typed in here.',
      // Form + date filters above the list, as in WordPress (src/components/admin/SubmissionFilters).
      components: { beforeListTable: ['/components/admin/SubmissionFilters#SubmissionFilters'] },
    },
    // The edit screen shows one simple table of answers and the Actions Log, like Elementor
    // (src/components/admin/SubmissionView). The stored fields stay (list columns, search, export)
    // but are not drawn on that screen.
    fields: ({ defaultFields }) => [
      { name: 'kcSubmission', type: 'ui', admin: { components: { Field: '/components/admin/SubmissionView#SubmissionView' } } },
      ...[...defaultFields, ...entryFields, actionsLogField].map(notInEditView),
    ],
    // Settings → Email: notification of every new submission (forms without their own emails).
    hooks: { beforeChange: [fillNameAndEmail], afterChange: [notifyOnSubmission] },
    // Create: visitors submit forms. Entries are read in the admin and never edited.
    access: { read: loggedIn, create: () => true, update: () => false, delete: editorsOnly },
  },
})

/** Collections that can be exported to / imported from CSV or JSON. */
const IMPORT_EXPORT_SLUGS = [
  'posts',
  'pages',
  'case-studies',
  'checklists',
  'data-sheets',
  'pillar-pages',
  'webinars',
  'categories',
  'tags',
  'domains',
  'industries',
  'services',
  'webinar-statuses',
  'redirects',
  'forms',
  FORM_ENTRIES_SLUG,
] as const

/**
 * Import / Export: an "Export" / "Import" button on each list above, and the history of exports and
 * imports under Plugins. Runs straight away (no background job), because the site on Vercel has no
 * job runner.
 */
export const importExport = importExportPlugin({
  collections: IMPORT_EXPORT_SLUGS.map((slug) => ({
    slug: slug as CollectionSlug,
    export: { disableJobsQueue: true },
    import: { disableJobsQueue: true },
  })),
  overrideExportCollection: ({ collection }) =>
    inPluginsGroup(collection, { read: editorsOrSEO, create: editorsOrSEO, update: editorsOrSEO, delete: editorsOrSEO }),
  overrideImportCollection: ({ collection }) =>
    inPluginsGroup(collection, { read: editorsOnly, create: editorsOnly, update: editorsOnly, delete: editorsOnly }),
})
