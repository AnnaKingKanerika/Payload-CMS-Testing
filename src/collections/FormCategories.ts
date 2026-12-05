import type { CollectionConfig } from 'payload'

import { editorsOnly, loggedIn } from '../access'

/**
 * Categories of the forms (Payload Form → Form Categories): "Ongoing Webinars", "ROI Calculators",
 * "Service Page Forms"… A form's Category (sidebar of its edit screen) puts it in one, and the
 * Category dropdown above All Forms shows only that category's forms. Editors add new categories
 * here or straight from a form's Category field.
 */
export const FormCategories: CollectionConfig = {
  slug: 'form-categories',
  labels: { singular: 'Form Category', plural: 'Form Categories' },
  admin: {
    group: 'Payload Form',
    useAsTitle: 'name',
    defaultColumns: ['name', 'description', 'updatedAt'],
    description: 'Groups for the forms, used to filter All Forms (e.g. Ongoing Webinars, ROI Calculators, Service Page Forms).',
  },
  access: { read: loggedIn, create: editorsOnly, update: editorsOnly, delete: editorsOnly },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true, unique: true },
    { name: 'description', label: 'Description', type: 'textarea', admin: { description: 'Optional: which forms belong here.' } },
  ],
}
