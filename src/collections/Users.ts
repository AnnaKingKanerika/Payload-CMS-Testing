import type { CollectionAfterLoginHook, CollectionConfig } from 'payload'

import { isAdmin, isAdminField, loggedIn } from '../access'
import { wpIdField } from '../fields/shared'
import { urlField } from '../fields/url'

/** Author page slug: lower case, letters/digits, "-" and "_" kept (WordPress nicenames like sagar_uppili). */
const authorSlug = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9_]+/g, '-')
    .replace(/^-+|-+$/g, '')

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

/** The CMS roles (also offered by Popups → Advanced rules → Hide for logged in users). */
export const USER_ROLES = [
  { label: 'Administrator', value: 'administrator' },
  { label: 'Editor', value: 'editor' },
  { label: 'Author', value: 'author' },
  { label: 'SEO Team', value: 'seo-team' },
]

/** WordPress users. Roles: administrator, editor, author, seo-team. ACF: Team Name, Author Details. */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'team_name'],
    // "Delete User": choose to move the user's content to the Trash or give it to another user first
    // (WordPress style). Payload's own Delete is off (access.delete below).
    components: { edit: { beforeDocumentControls: ['/components/admin/DeleteUser#DeleteUser'] } },
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // Password reset email with a full link (Payload's own is relative without a serverURL, and a fixed
    // serverURL would break Vercel preview deployments). The address comes from trusted settings only,
    // never from the request's Host header (a forged Host would mail the reset token to another site):
    // SITE_URL, else Vercel's production domain, else localhost when working locally.
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      generateEmailSubject: () => 'Reset your Kanerika CMS password',
      generateEmailHTML: (args) => {
        const { req, token, user } = args ?? {}
        const host = req?.headers?.get('host') ?? ''
        const origin = (
          process.env.SITE_URL ||
          process.env.NEXT_PUBLIC_SITE_URL ||
          (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
          (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : 'http://localhost:3000')
        ).replace(/\/$/, '')
        const link = `${origin}/admin/reset/${encodeURIComponent(String(token ?? ''))}`
        const name = (user as { name?: string } | undefined)?.name?.replace(/[<>&"]/g, '') || 'there'
        return `<div style="font:15px/1.6 Arial,sans-serif;color:#1d2327">
<p>Hi ${name},</p>
<p>Someone asked to reset the password of your Kanerika CMS account. To choose a new password, open this link (valid for 1 hour):</p>
<p><a href="${link}" style="display:inline-block;padding:10px 16px;background:#2271b1;color:#fff;text-decoration:none;border-radius:3px">Reset password</a></p>
<p style="color:#646970;font-size:13px">Or copy this address into your browser: ${link}</p>
<p style="color:#646970;font-size:13px">If you did not ask for this, ignore this email: your password stays the same.</p>
</div>`
      },
    },
  },
  hooks: {
    afterLogin: [recordLogin],
  },
  access: {
    read: loggedIn,
    create: isAdmin,
    // Never through Payload's Delete button / API: the content must be handled first. Administrators
    // delete users with "Delete User" (src/app/(frontend)/next/delete-user), which does both.
    delete: () => false,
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
      options: USER_ROLES,
      access: { create: isAdminField, update: isAdminField },
      admin: { position: 'sidebar' },
    },
    {
      // WordPress's "nicename": the author page is /author/<slug>/ (same URLs as kanerika.com).
      name: 'slug',
      label: 'Author page URL',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'The author page address: /author/<this>/. Filled from the Display Name when left empty. Shown only for people who wrote or reviewed a published post.',
      },
      hooks: {
        beforeValidate: [
          ({ value, data, originalDoc }) => {
            const from = String(value ?? '').trim() || String(data?.name ?? originalDoc?.name ?? '').trim()
            return authorSlug(from) || undefined
          },
        ],
      },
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
