import type { GlobalConfig } from 'payload'

import { editorsOnly, loggedIn } from '../access'

export const EMAIL_SETTINGS_SLUG = 'email-settings'

/**
 * Settings → Email: who is told about new form submissions. The SMTP server itself (host, login,
 * password, From address) is set in environment variables only (src/lib/email/adapter.ts); this
 * screen shows whether it is connected and can send a test email.
 */
export const EmailSettings: GlobalConfig = {
  slug: EMAIL_SETTINGS_SLUG,
  label: 'Email',
  admin: {
    group: 'Settings',
    description: 'Form notification emails. The mail server and its password are set by the site administrator (environment variables), not here.',
  },
  access: { read: loggedIn, update: editorsOnly },
  fields: [
    { name: 'status', type: 'ui', admin: { components: { Field: '/components/admin/EmailStatus#EmailStatus' } } },
    {
      name: 'notifyOnSubmission',
      label: 'Email a notification for every form submission',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'Sent for every form on the site (Get Started, Newsletter, downloads, webinars, Form Builder forms). A form that has its own emails in Payload Form → All Forms sends those instead.',
      },
    },
    {
      name: 'recipients',
      label: 'Send notifications to',
      type: 'text',
      admin: {
        placeholder: 'marketing@example.com, sales@example.com',
        description: 'One or more addresses, separated by commas.',
        condition: (data) => data?.notifyOnSubmission !== false,
      },
      validate: (value: unknown) => {
        if (!value) return true
        const bad = String(value)
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
        return bad.length ? `Not an email address: ${bad.join(', ')}` : true
      },
    },
    {
      name: 'subjectPrefix',
      label: 'Subject starts with',
      type: 'text',
      defaultValue: '[Kanerika website]',
      admin: { condition: (data) => data?.notifyOnSubmission !== false },
    },
  ],
}
