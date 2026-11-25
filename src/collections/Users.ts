import type { CollectionAfterLoginHook, CollectionConfig } from 'payload'

import { isAdmin, isAdminField, loggedIn } from '../access'
import { wpIdField } from '../fields/shared'
import { urlField } from '../fields/url'

/** Stamps the login time, shown in the dashboard's "Recently Logged In" box. */
const recordLogin: CollectionAfterLoginHook = async ({ req, user }) => {
  try {
    await req.payload.update({
      collection: 'users',
      id: user.id,
      data: { lastLoginAt: new Date().toISOString() },
      depth: 0,
      req,
    })
  } catch (err) {
    req.payload.logger.warn({ err, msg: 'Could not record last login time' })
  }
  return user
}

/** WordPress users. Roles: administrator, editor, author, seo-team. ACF: Team Name, Author Details. */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'team_name'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
  },
  hooks: {
    afterLogin: [recordLogin],
  },
  access: {
    read: loggedIn,
    create: isAdmin,
    delete: isAdmin,
    update: ({ req }) => {
      if (!req.user) return false
      if ((req.user as { role?: string }).role === 'administrator') return true
      return { id: { equals: req.user.id } }
    },
  },
  fields: [
    // Email added by default
    { name: 'name', label: 'Display Name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'author',
      options: [
        { label: 'Administrator', value: 'administrator' },
        { label: 'Editor', value: 'editor' },
        { label: 'Author', value: 'author' },
        { label: 'SEO Team', value: 'seo-team' },
      ],
      access: { create: isAdminField, update: isAdminField },
      admin: { position: 'sidebar' },
    },
    // ACF "Team Name" default.
    { name: 'team_name', label: 'Team Name', type: 'text', defaultValue: 'Kanerika’s Editorial Team' },
    {
      type: 'collapsible',
      label: 'Author Details',
      fields: [
        { name: 'designation', label: 'Designation', type: 'text' },
        {
          name: 'author_profile_picture',
          label: 'Author Profile Picture',
          type: 'upload',
          relationTo: 'media',
        },
        urlField('author_linkedin_url', 'Linkedin URL'),
        {
          name: 'bio',
          label: 'Biographical Info',
          type: 'textarea',
          admin: { description: 'Shown in the author box under the posts this person wrote or reviewed.' },
        },
      ],
    },
    {
      name: 'lastLoginAt',
      label: 'Last Login',
      type: 'date',
      access: { update: () => false },
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    wpIdField,
  ],
}
