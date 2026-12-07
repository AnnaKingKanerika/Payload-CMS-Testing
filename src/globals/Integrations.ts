import type { GlobalConfig } from 'payload'

import { isAdmin, isAdminField } from '../access'

export const INTEGRATIONS_SLUG = 'integrations'

/**
 * Settings → Integrations: keys for the outside services the site uses, one section each.
 * Administrators only. Secrets are stored encrypted with PAYLOAD_SECRET and never shown again.
 * For now: Google reCAPTCHA v3 (src/lib/forms/recaptcha.ts); a form uses it when its own
 * "Protect with reCAPTCHA" box is ticked (Payload Form → All Forms).
 */
export const Integrations: GlobalConfig = {
  slug: INTEGRATIONS_SLUG,
  label: 'Integrations',
  admin: {
    group: 'Settings',
    description: 'Keys for the outside services the website uses. Administrators only; secret keys are saved encrypted and never shown again.',
  },
  access: { read: isAdmin, update: isAdmin },
  fields: [
    {
      name: 'recaptcha',
      label: 'Google reCAPTCHA v3',
      type: 'group',
      access: { read: isAdminField, update: isAdminField },
      admin: {
        description:
          'Invisible spam check on form submits. Create the keys at google.com/recaptcha/admin (type "Score based (v3)", domain kanerika.com). Each form is protected when "Protect with reCAPTCHA" is ticked on it in Payload Form → All Forms.',
      },
      fields: [
        { name: 'status', type: 'ui', admin: { components: { Field: '/components/admin/RecaptchaStatus#RecaptchaStatus' } } },
        {
          name: 'enabled',
          label: 'Use reCAPTCHA v3',
          type: 'checkbox',
          defaultValue: true,
          admin: { description: 'Untick to switch the check off on every form without removing the keys.' },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'siteKey',
              label: 'Site key',
              type: 'text',
              admin: { width: '50%', placeholder: '6Lc…', description: 'The public key: it goes in the website pages.' },
            },
            {
              // Typed here, saved encrypted below, never shown again (src/components/admin/SmtpPasswordField).
              name: 'newSecretKey',
              label: 'Secret key',
              type: 'text',
              virtual: true,
              admin: {
                width: '50%',
                components: {
                  Field: {
                    path: '/components/admin/SmtpPasswordField#SmtpPasswordField',
                    clientProps: {
                      savedFlag: 'hasSecretKey',
                      emptyHint: 'Secret key from Google',
                      savedHint: '✓ A secret key is saved (encrypted). Leave empty to keep it.',
                    },
                  },
                },
              },
              hooks: {
                beforeChange: [
                  ({ value, siblingData, req }) => {
                    if (typeof value === 'string' && value.trim()) {
                      siblingData.secretKeyEncrypted = req.payload.encrypt(value.trim())
                      siblingData.hasSecretKey = true
                    }
                    return undefined
                  },
                ],
                afterRead: [() => ''],
              },
            },
          ],
        },
        { name: 'secretKeyEncrypted', type: 'text', hidden: true },
        { name: 'hasSecretKey', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
        {
          name: 'minScore',
          label: 'Lowest score let through',
          type: 'number',
          defaultValue: 0.5,
          min: 0,
          max: 1,
          admin: {
            step: 0.1,
            description:
              "Google scores each submit from 0.0 (a bot) to 1.0 (a person); below this it is refused. 0.5 is Google's suggestion; lower it (e.g. 0.3) if real people are being refused.",
          },
        },
      ],
    },
  ],
}
