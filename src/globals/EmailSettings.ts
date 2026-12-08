import type { GlobalConfig } from 'payload'

import { editorsOnly, isAdminField, loggedIn } from '../access'

export const EMAIL_SETTINGS_SLUG = 'email-settings'

/**
 * Settings → Email SMTP: the mail server the site sends with (administrators only; the password is
 * stored encrypted and never shown again), who is told about new form submissions, and a status
 * box that checks the connection and sends a test email. See src/lib/email/adapter.ts.
 */
export const EmailSettings: GlobalConfig = {
  slug: EMAIL_SETTINGS_SLUG,
  label: 'Email SMTP',
  admin: {
    group: 'Settings',
    description: 'The mail server the website sends from, and who gets form notification emails.',
  },
  access: { read: loggedIn, update: editorsOnly },
  fields: [
    { name: 'status', type: 'ui', admin: { components: { Field: '/components/admin/EmailStatus#EmailStatus' } } },
    {
      // The mail server the site sends with (src/lib/email/adapter.ts reads it for every email, so a
      // change works without a deploy). Administrators only. Empty server: Vercel's SMTP_* settings.
      name: 'smtp',
      label: 'Mail server (SMTP)',
      type: 'group',
      access: { read: isAdminField, update: isAdminField },
      admin: {
        description:
          'The account the website sends its emails from. Microsoft 365: server smtp.office365.com, port 587, STARTTLS, the mailbox address as username (Authenticated SMTP must be on for that mailbox). Leave Server empty to use the settings in Vercel.',
      },
      fields: [
        { name: 'host', label: 'Server', type: 'text', admin: { placeholder: 'smtp.office365.com' } },
        {
          type: 'row',
          fields: [
            { name: 'port', label: 'Port', type: 'number', defaultValue: 587, min: 1, max: 65535, admin: { width: '30%' } },
            {
              name: 'security',
              label: 'Security',
              type: 'select',
              defaultValue: 'starttls',
              options: [
                { label: 'STARTTLS (port 587, recommended)', value: 'starttls' },
                { label: 'SSL / TLS (port 465)', value: 'ssl' },
                { label: 'None (not recommended)', value: 'none' },
              ],
              admin: { width: '70%' },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'username', label: 'Username', type: 'text', admin: { width: '50%', placeholder: 'no-reply@kanerika.com', autoComplete: 'off' } as never },
            {
              // Typed here, saved encrypted below, never shown again (src/components/admin/SmtpPasswordField).
              name: 'newPassword',
              label: 'Password',
              type: 'text',
              virtual: true,
              admin: { width: '50%', components: { Field: '/components/admin/SmtpPasswordField#SmtpPasswordField' } },
              hooks: {
                beforeChange: [
                  ({ value, siblingData, req }) => {
                    if (typeof value === 'string' && value.trim()) {
                      siblingData.passwordEncrypted = req.payload.encrypt(value.trim())
                      siblingData.hasPassword = true
                    }
                    return undefined
                  },
                ],
                afterRead: [() => ''],
              },
            },
          ],
        },
        {
          // The password, encrypted with PAYLOAD_SECRET (src/lib/email/adapter.ts decrypts it to send).
          // Hidden: never sent to the browser or the API.
          name: 'passwordEncrypted',
          type: 'text',
          hidden: true,
        },
        { name: 'hasPassword', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
        {
          type: 'row',
          fields: [
            { name: 'fromAddress', label: 'From address', type: 'email', admin: { width: '50%', placeholder: 'no-reply@kanerika.com', description: 'Usually the same mailbox as the username (Microsoft 365 only sends as that mailbox or one it may send as).' } },
            { name: 'fromName', label: 'From name', type: 'text', defaultValue: 'Kanerika', admin: { width: '50%' } },
          ],
        },
      ],
    },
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
      // Not used: the subject is always "Contact Request from website {page title} page" (src/lib/email/notify.ts).
      admin: { hidden: true },
    },
  ],
}
