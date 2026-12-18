import { formBuilderPlugin } from '@payloadcms/plugin-form-builder'
import { importExportPlugin } from '@payloadcms/plugin-import-export'
import type { Access, Block, CollectionBeforeChangeHook, CollectionConfig, CollectionSlug, Config, Field } from 'payload'

import { FormCategories } from '../collections/FormCategories'
import { addSubmissionDetails, checkHoneypotAndEmail, checkRecaptcha, fillFormName, syncEntryFormNames } from '../lib/forms/submissionChecks'

import { editorsOnly, editorsOnlyField, editorsOrSEO, hasRole, type Role } from '../access'
import { notifyOnSubmission } from '../lib/email/notify'
import { trackingField } from '../fields/tracking'

/**
 * Payload's official plugins, set up for the Kanerika CMS. Their screens sit in the sidebar under
 * Settings (Import, Export) and Tools (src/components/admin/Nav/menu.ts); Payload Plugins lists them.
 * SEO and Redirects are configured in payload.config.ts (they existed before this file).
 */

/** Admin group of the Import and Export screens (sidebar: Settings → Import, Export). */
export const PLUGINS_GROUP = 'Settings'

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

/**
 * An entry's link to its form may be empty: deleting a form from All Forms keeps its entries
 * (their form name stays in formName) instead of being refused. The website always sends a form.
 * Its list column shows the saved form name for entries of a deleted form.
 */
const optionalForm = (field: Field): Field =>
  'name' in field && field.name === 'form'
    ? ({
        ...field,
        required: false,
        admin: { ...(field.admin ?? {}), components: { ...(field.admin?.components ?? {}), Cell: '/components/admin/SubmissionFormCell#SubmissionFormCell' } },
      } as Field)
    : field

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
  // The form's title when the entry was saved: the entry keeps it after its form is deleted
  // (All Forms cleanup), so Submissions still show and filter by it.
  { name: 'formName', label: 'Form name', type: 'text', index: true, admin: { readOnly: true } },
  trackingField(),
]

/** Statuses of an entry, as in WordPress Flamingo: new until an editor opens it, or spam. */
export const ENTRY_STATUSES = [
  { label: 'New', value: 'new' },
  { label: 'Read', value: 'read' },
  { label: 'Spam', value: 'spam' },
] as const

/**
 * Status of an entry (sidebar; list column and quick views above the list). New entries start as
 * "new" (visitors cannot set it); opening one marks it "read"; editors can mark it spam or unread
 * (src/components/admin/SubmissionView). Only administrators and editors change it.
 */
const statusField: Field = {
  name: 'status',
  label: 'Status',
  type: 'select',
  options: ENTRY_STATUSES.map((o) => ({ label: o.label, value: o.value })),
  defaultValue: 'new',
  index: true,
  access: { create: editorsOnlyField, update: editorsOnlyField },
  admin: {
    position: 'sidebar',
    components: { Cell: '/components/admin/SubmissionStatusCell#SubmissionStatusCell' },
  },
}

/**
 * Entries are never edited: on update every stored field keeps its saved value (Payload drops a
 * field the user may not update and puts back the document's value). Only the Status changes.
 * Scripts using the Local API (overrideAccess) and the Actions Log (raw SQL) are not affected.
 */
const lockOnUpdate = (field: Field): Field => {
  if (field.type === 'row' || field.type === 'collapsible') return { ...field, fields: field.fields.map(lockOnUpdate) } as Field
  if (!('name' in field) || field.type === 'ui') return field
  const access = 'access' in field ? field.access : undefined
  return { ...field, access: { ...(access ?? {}), update: () => false } } as Field
}

/** Each field type's name, shown in the header of its row (src/components/admin/FormFieldLabel). */
const FIELD_TYPE_LABELS: Record<string, string> = {
  text: 'Text',
  textarea: 'Text Area',
  email: 'Email',
  number: 'Number',
  select: 'Select',
  radio: 'Radio',
  checkbox: 'Checkbox',
  date: 'Date',
  country: 'Country',
  state: 'State',
  message: 'Message (text block)',
  honeypot: 'Honeypot (spam trap)',
  phone: 'Phone',
}

/** Field types that get a Placeholder box (Select already has one; checkbox / radio / message have no box). */
const WITH_PLACEHOLDER = ['text', 'textarea', 'email', 'number', 'date', 'country', 'state']

const DEFAULT_VALUE_HELP =
  'Optional: already filled in when the form opens. {{page_title}} is replaced with the title of the page the form is on; {{form_topic}} with its Form topic (Pages → Form topic). On a page without a Form topic, a default value with {{form_topic}} is left out.'

/** Clearer words on a field row's own settings: Field ID instead of "Name", help on default values. */
function relabelFieldSettings(fields: Field[]): Field[] {
  return fields.map((f) => {
    if (f.type === 'row') return { ...f, fields: relabelFieldSettings(f.fields) }
    if (!('name' in f)) return f
    if (f.name === 'name' && f.type === 'text')
      return {
        ...f,
        label: 'Field ID',
        admin: {
          ...f.admin,
          description: 'Short ID of this answer, e.g. email, first_name. Lowercase, no spaces. Used in emails as {{field_id}}.',
        },
      } as Field
    if (f.name === 'label' && f.type === 'text') return { ...f, label: 'Label', admin: { ...f.admin, description: 'Shown to visitors above the field.' } } as Field
    if (f.name === 'defaultValue') return { ...f, label: 'Default Value', admin: { ...f.admin, description: DEFAULT_VALUE_HELP } } as Field
    if (f.name === 'placeholder') return { ...f, label: 'Placeholder', admin: { ...f.admin, description: 'Grey hint shown inside the empty field.' } } as Field
    return f
  })
}

/** The form's field types: Field ID label, Placeholder box, row header with the field's own label. */
function formFieldBlocks(blocks: Block[]): Block[] {
  return blocks.map((block) => {
    let fields = relabelFieldSettings(block.fields)
    if (WITH_PLACEHOLDER.includes(block.slug)) {
      const at = fields.findIndex((f) => f.type === 'row' && f.fields.some((s) => 'name' in s && s.name === 'defaultValue'))
      const placeholderRow: Field = {
        type: 'row',
        fields: [{ name: 'placeholder', label: 'Placeholder', type: 'text', admin: { width: '50%', description: 'Grey hint shown inside the empty field.' } }],
      }
      fields = at >= 0 ? [...fields.slice(0, at + 1), placeholderRow, ...fields.slice(at + 1)] : [...fields, placeholderRow]
    }
    return {
      ...block,
      fields,
      admin: {
        ...block.admin,
        // The header shows the type and the field's label ("03 Text Area Message") instead of an
        // "Untitled" name box.
        disableBlockName: true,
        components: {
          ...block.admin?.components,
          Label: { path: '/components/admin/FormFieldLabel#FormFieldLabel', clientProps: { typeLabel: FIELD_TYPE_LABELS[block.slug] ?? block.slug } },
        },
      },
    }
  })
}

const EMAIL_LABELS: Record<string, [string, string?]> = {
  emailTo: ['Send to', 'Main recipient(s), comma separated. {{email}} sends it to the visitor who filled in the form.'],
  cc: ['CC', 'Also receive a copy (visible to everyone on the email). Comma separated.'],
  bcc: ['BCC', 'Also receive a hidden copy. Comma separated.'],
  replyTo: ['Reply-to', 'Where replies go, e.g. {{email}} to answer the visitor directly. Empty: the From address.'],
  emailFrom: ['From', 'Sender shown in the inbox, e.g. Kanerika <marketing@kanerika.com>. Empty: the site’s email settings.'],
  subject: ['Subject'],
  message: ['Message'],
}

function relabelEmailFields(fields: Field[]): Field[] {
  return fields.map((f) => {
    if (f.type === 'row') return { ...f, fields: relabelEmailFields(f.fields) }
    if (!('name' in f) || !EMAIL_LABELS[f.name]) return f
    const [label, description] = EMAIL_LABELS[f.name]
    return { ...f, label, admin: { ...f.admin, ...(description ? { description } : {}) } } as Field
  })
}

/** Clearer names for the plugin's on-page confirmation, so it is not mixed up with the confirmation email. */
const ON_PAGE_LABELS: Record<string, [string, string]> = {
  confirmationType: ['After they submit', 'Show a thank-you message on the page, or send them to another page.'],
  confirmationMessage: ['Thank-you message on the page', 'Shown on the page in place of the form after they submit. This is not an email.'],
}
const relabel = (fields: Field[]): Field[] =>
  fields.map((f) => {
    const l = 'name' in f ? ON_PAGE_LABELS[f.name] : undefined
    return l ? ({ ...f, label: l[0], admin: { ...f.admin, description: l[1] } } as Field) : f
  })

/** Variables every form email understands (src/lib/email/formEmail.ts fillVariables). */
const VARIABLES_HELP =
  'Variables: {{field_id}} for any answer (e.g. {{name}}, {{email}}), {{all_fields}} for every answer, {{page_title}}, {{page_url}}, {{form_title}}, {{date}}, {{time}}.'

/** The visitor's confirmation email (like Elementor's "Email 2"). Sent only when ticked. */
const customerEmailGroup: Field = {
  name: 'customerEmail',
  type: 'group',
  label: 'Confirmation email (to their inbox)',
  admin: { description: `Sent to the person who filled in the form, right after they submit. ${VARIABLES_HELP}` },
  fields: [
    {
      name: 'enabled',
      label: 'Send a confirmation email to the visitor',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tick to send this email. The settings below are saved either way.' },
    },
    {
      name: 'subject',
      label: 'Customer subject',
      type: 'text',
      defaultValue: 'Thank You for Reaching out to Kanerika',
      admin: { description: 'Subject line of the confirmation email. Variables work here, e.g. "Thanks {{name}}".' },
    },
    {
      name: 'message',
      label: 'Customer message',
      type: 'textarea',
      defaultValue:
        'Hello {{name}},\n\nThank you for getting in touch with us! We’ve received your query and our team is reviewing it. You can expect a response shortly.\n\nWe look forward to connecting with you!\n\nBest regards,\nTeam Kanerika',
      admin: { rows: 8, description: 'Line breaks are kept.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'to', label: 'Send to', type: 'text', defaultValue: '{{email}}', admin: { width: '50%', description: 'The visitor: {{email}} (the Field ID of the email field).' } },
        { name: 'replyTo', label: 'Reply-to', type: 'text', defaultValue: 'marketing@kanerika.com', admin: { width: '50%', description: 'Where the visitor’s reply goes (admin mail).' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'cc', label: 'CC', type: 'text', admin: { width: '50%', description: 'Comma separated.' } },
        { name: 'bcc', label: 'BCC', type: 'text', admin: { width: '50%', description: 'Comma separated, hidden from the visitor.' } },
      ],
    },
  ],
}

/** The team's notification of each submission (like Elementor's "Email"). */
const adminEmailGroup: Field = {
  name: 'adminEmail',
  type: 'group',
  label: 'Notification email to the team',
  admin: {
    description: `Sent to the team for every submission (unless notifications are off in Settings → Email SMTP). Empty boxes use the defaults. ${VARIABLES_HELP}`,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'to', label: 'Send to', type: 'text', admin: { width: '50%', description: 'Comma separated. Empty: the recipients in Settings → Email SMTP.' } },
        { name: 'replyTo', label: 'Reply-to', type: 'text', admin: { width: '50%', placeholder: '{{email}}', description: 'Empty: replies go to the visitor.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'cc', label: 'CC', type: 'text', admin: { width: '50%', description: 'Comma separated, e.g. lead.validation@kanerika.com' } },
        { name: 'bcc', label: 'BCC', type: 'text', admin: { width: '50%', description: 'Comma separated, hidden copy.' } },
      ],
    },
    { name: 'subject', label: 'Admin subject', type: 'text', admin: { placeholder: 'Contact Request from website {{page_title}} page', description: 'Empty: “Contact Request from website {{page_title}} page”.' } },
    {
      name: 'message',
      label: 'Admin message',
      type: 'textarea',
      admin: { rows: 6, placeholder: '{{all_fields}}', description: 'Empty: every answer, one per line (as on WordPress). Line breaks are kept.' },
    },
    {
      name: 'metadata',
      label: 'Meta data at the bottom',
      type: 'select',
      hasMany: true,
      defaultValue: ['date', 'time', 'page_url'],
      options: [
        { label: 'Date', value: 'date' },
        { label: 'Time', value: 'time' },
        { label: 'Page URL', value: 'page_url' },
      ],
      admin: { description: 'Shown under a line at the end of the email.' },
    },
  ],
}

const section = (label: string, fields: Field[], initCollapsed = false): Field => ({ type: 'collapsible', label, admin: { initCollapsed }, fields })

/**
 * Settings of All Forms, in folding sections: Form fields, Button settings, Customer (what the
 * visitor sees and gets), Admin (the team's email), More email notifications; and the sidebar's
 * Category, reCAPTCHA switch and pages list.
 */
const formFields = ({ defaultFields }: { defaultFields: Field[] }): Field[] => {
  const byName = (name: string) => defaultFields.find((f) => 'name' in f && f.name === name)
  const take = (...names: string[]) => names.map(byName).filter(Boolean) as Field[]
  const fields = byName('fields') as Field & { blocks: Block[] }
  const emails = byName('emails') as Field & { fields: Field[]; admin?: Record<string, any> }
  const known = new Set(['title', 'fields', 'submitButtonLabel', 'confirmationType', 'confirmationMessage', 'redirect', 'emails'])
  return [
    ...take('title'),
    section('Form fields', [{ ...fields, blocks: formFieldBlocks(fields.blocks) } as Field]),
    section('Button settings', take('submitButtonLabel')),
    section('Customer', [...relabel(take('confirmationType', 'confirmationMessage', 'redirect')), customerEmailGroup]),
    section('Admin', [adminEmailGroup]),
    section(
      'More email notifications',
      [
        {
          ...emails,
          label: 'Email notifications',
          labels: { singular: 'Email', plural: 'Emails' },
          admin: {
            ...emails.admin,
            description:
              'Extra emails, each with its own Send to, CC, BCC, subject and message (advanced). An email here to a fixed address replaces the Admin email above. Variables: {{field_id}}, {{page_url}}, {{page_title}}, {{submitted_at}}, and {{*:table}} for every answer in a table.',
            components: { ...emails.admin?.components, RowLabel: '/components/admin/FormFieldLabel#EmailRowLabel' },
          },
          fields: relabelEmailFields(emails.fields),
        } as Field,
      ],
      true,
    ),
    // Anything the plugin adds later stays on the screen.
    ...defaultFields.filter((f) => !('name' in f) || !known.has(f.name)),
  {
    name: 'category',
    label: 'Category',
    type: 'relationship',
    relationTo: 'form-categories' as CollectionSlug,
    admin: {
      position: 'sidebar',
      description: 'Group of this form, used to filter All Forms. Add a new one with +.',
      // All Forms list: a dropdown in each row that saves the category straight away.
      components: { Cell: '/components/admin/FormCategoryCell#FormCategoryCell' },
    },
  },
  {
    name: 'recaptcha',
    label: 'Protect with reCAPTCHA',
    type: 'checkbox',
    defaultValue: true,
    admin: {
      position: 'sidebar',
      description: 'Invisible spam check on every submit (Google reCAPTCHA v3; keys in Settings → Integrations). Untick only for forms that must work without it.',
    },
  },
  {
    // Sidebar list of the pages the form is on and its submissions came from (src/components/admin/FormPages).
    name: 'pagesWithForm',
    type: 'ui',
    admin: { position: 'sidebar', components: { Field: '/components/admin/FormPages#FormPages' } },
  },
  ]
}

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
/** The site's address for the admin's form preview (as src/collections/createContentType.ts absolutePreviewURL). */
function formPreviewURL(req: { headers: Headers; payload: { config: { serverURL?: string } } }, id: unknown): string | null {
  if (id == null || id === '') return null
  const path = `/form-preview/${id}/`
  const configured = process.env.NEXT_PUBLIC_SERVER_URL || req.payload.config.serverURL
  if (configured) return `${configured.replace(/\/$/, '')}${path}`
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!host) return path
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0] ?? (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  return `${proto}://${host}${path}`
}

const formBuilderBase = formBuilderPlugin({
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
    // Phone number: a phone keypad on mobile; +, spaces, dashes and brackets allowed, checked to
    // look like a phone number (src/components/site/FormBuilderForm.tsx, submissionChecks.ts).
    phone: {
      slug: 'phone',
      labels: { singular: 'Phone', plural: 'Phones' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Field ID', type: 'text', required: true, defaultValue: 'phone', admin: { width: '50%' } },
            { name: 'label', label: 'Label', type: 'text', localized: false, admin: { width: '50%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'width', label: 'Field Width (percentage)', type: 'number', admin: { width: '50%' } },
            { name: 'required', label: 'Required', type: 'checkbox', admin: { width: '50%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'defaultValue', label: 'Default Value', type: 'text', admin: { width: '50%' } },
            { name: 'placeholder', label: 'Placeholder', type: 'text', defaultValue: 'Enter your phone number', admin: { width: '50%' } },
          ],
        },
      ],
    } as Block,
    // Spam trap: a box people never see; a submit with it filled in is refused
    // (src/components/site/FormBuilderForm.tsx, src/lib/forms/submissionChecks.ts).
    honeypot: {
      slug: 'honeypot',
      labels: { singular: 'Honeypot (spam trap)', plural: 'Honeypots' },
      fields: [
        {
          name: 'name',
          label: 'Field ID',
          type: 'text',
          required: true,
          defaultValue: 'website_url',
          admin: {
            description:
              'A hidden box that visitors never see; spam bots fill it in, and their submits are refused. Nothing to set up: keep the ID (any name not used by another field). Not saved with the answers.',
          },
        },
      ],
    } as Block,
  },
  // A form can send visitors to one of these after submitting (or to a custom URL).
  redirectRelationships: ['pages', 'posts'],
  formOverrides: {
    admin: {
      group: FORMS_GROUP,
      defaultColumns: ['title', 'category', 'recaptcha', 'updatedAt'],
      components: {
        // "How to use forms" guide popup: on All Forms and on a form's edit screen.
        beforeList: [{ path: '/components/admin/HelpGuide#HelpGuide', clientProps: { topic: 'forms' } }],
        // Category dropdown above the list (src/components/admin/FormCategoryFilter).
        beforeListTable: ['/components/admin/FormCategoryFilter#FormCategoryFilter'],
        edit: {
          beforeDocumentControls: [
            // As in the post editor: side menu closed while editing, "All Forms" back button.
            '/components/admin/EditorChrome#EditorChrome',
            { path: '/components/admin/HelpGuide#HelpGuide', clientProps: { topic: 'forms' } },
          ],
        },
      },
      // Live Preview (the eye button at the top): the form as visitors see it, beside the editor,
      // following every change before it is saved (src/app/(frontend)/form-preview).
      livePreview: {
        url: ({ data, req }) => formPreviewURL(req as never, data?.id) ?? '',
        breakpoints: [
          { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
          { label: 'Desktop', name: 'desktop', width: 1200, height: 900 },
        ],
      },
      preview: (doc, { req }) => formPreviewURL(req as never, doc?.id),
    },
    fields: formFields,
    // A renamed form passes its new title to its entries' saved form name.
    hooks: { afterChange: [syncEntryFormNames] },
    // Read: the website draws the form for every visitor.
    access: { read: () => true, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  },
  formSubmissionOverrides: {
    slug: FORM_ENTRIES_SLUG,
    labels: { singular: 'Submission', plural: 'Submissions' },
    admin: {
      group: FORMS_GROUP,
      useAsTitle: 'name',
      defaultColumns: ['status', 'name', 'email', 'form', 'page', 'createdAt'],
      listSearchableFields: ['name', 'email', 'page', 'formName'],
      description: 'Answers sent from every form on the website. They are saved by the website, not typed in here.',
      // Form + date filters above the list, as in WordPress (src/components/admin/SubmissionFilters).
      components: { beforeListTable: ['/components/admin/SubmissionFilters#SubmissionFilters'] },
    },
    // The edit screen shows one simple table of answers and the Actions Log, like Elementor
    // (src/components/admin/SubmissionView). The stored fields stay (list columns, search, export)
    // but are not drawn on that screen.
    fields: ({ defaultFields }) => [
      { name: 'kcSubmission', type: 'ui', admin: { components: { Field: '/components/admin/SubmissionView#SubmissionView' } } },
      ...[...defaultFields.map(optionalForm), ...entryFields, actionsLogField].map(notInEditView).map(lockOnUpdate),
      statusField,
    ],
    // Settings → Email SMTP: notification of every new submission (forms without their own emails).
    // Website submits: reCAPTCHA check (forms with it on), then page, page URL and date / time added
    // to the answers (src/lib/forms/submissionChecks.ts).
    hooks: { beforeValidate: [checkRecaptcha, checkHoneypotAndEmail], beforeChange: [addSubmissionDetails, fillFormName, fillNameAndEmail], afterChange: [notifyOnSubmission] },
    // Create: visitors submit forms. Entries are leads (contact details): read (and so exported)
    // by administrators and editors only, not authors or the SEO team. Update: administrators and
    // editors, and only the Status (every other field is locked by lockOnUpdate).
    access: { read: editorsOnly, create: () => true, update: editorsOnly, delete: editorsOnly },
  },
})

/** Form Builder, plus Payload Form → Form Categories (the forms' Category field). */
export const formBuilder = (config: Config): Config | Promise<Config> =>
  formBuilderBase({ ...config, collections: [...(config.collections ?? []), FormCategories] })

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
  'form-categories',
  'media',
  'reuse-templates',
  'containers',
  'custom-code',
  // Not users: their records hold password hashes and login data.
] as const

/**
 * Export history (Settings → Export): administrators and editors see every export; the SEO team
 * only exports of other content, as exported Submissions hold leads (and stay readable here after
 * the export, whoever made it).
 */
const readExports: Access = ({ req }) => {
  const user = req.user as { role?: Role | null } | null
  if (hasRole(user, 'administrator', 'editor')) return true
  if (hasRole(user, 'seo-team')) return { collectionSlug: { not_equals: FORM_ENTRIES_SLUG } }
  return false
}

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
    inPluginsGroup(collection, { read: readExports, create: editorsOrSEO, update: readExports, delete: readExports }),
  overrideImportCollection: ({ collection }) =>
    inPluginsGroup(collection, { read: editorsOnly, create: editorsOnly, update: editorsOnly, delete: editorsOnly }),
})
