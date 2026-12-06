'use client'

import type { TextFieldClientComponent } from 'payload'
import { FieldLabel, useField, useFormFields } from '@payloadcms/ui'
import React from 'react'

/**
 * Settings → Email → Mail server: the SMTP password. A password box that is always empty: what is
 * typed is saved encrypted (EmailSettings newPassword hook) and never sent back to the browser.
 * Left empty, the saved password is kept.
 */
export const SmtpPasswordField: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue } = useField<string>({ path })
  const hasPasswordPath = path.replace(/newPassword$/, 'hasPassword')
  const hasPassword = useFormFields(([fields]) => Boolean(fields[hasPasswordPath]?.value))
  const [show, setShow] = React.useState(false)
  const id = `field-${path.replace(/\./g, '__')}`

  return (
    <div className="field-type text" style={{ flex: '1 1 auto' }}>
      <FieldLabel htmlFor={id} label={field.label} path={path} />
      <div className="field-type__wrap" style={{ position: 'relative' }}>
        <input
          id={id}
          name={path}
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          value={value ?? ''}
          onChange={(e) => setValue(e.target.value)}
          placeholder={hasPassword ? '•••••••• (saved, type to change)' : 'Mailbox password or app password'}
          style={{ paddingRight: 64 }}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 0,
            cursor: 'pointer',
            color: 'var(--theme-elevation-600)',
            fontSize: 12,
          }}
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      <div className="field-description" style={{ marginTop: 6, color: 'var(--theme-elevation-500)', fontSize: 13 }}>
        {hasPassword
          ? '✓ A password is saved (encrypted). Leave empty to keep it.'
          : 'No password saved yet.'}
      </div>
    </div>
  )
}
