'use client'

import type { TextFieldClientProps } from 'payload'
import { FieldLabel, useField, useFormFields } from '@payloadcms/ui'
import React from 'react'

type Props = TextFieldClientProps & {
  /** Sibling checkbox that is ticked once a value is saved (default hasPassword). */
  savedFlag?: string
  emptyHint?: string
  savedHint?: string
}

/**
 * A secret box that is always empty: what is typed is saved encrypted (the field's beforeChange
 * hook) and never sent back to the browser. Left empty, the saved value is kept.
 * Used for Settings → Email SMTP → SMTP password and Payload Form → reCAPTCHA → Secret key.
 */
export const SmtpPasswordField = ({ field, path, savedFlag = 'hasPassword', emptyHint, savedHint }: Props) => {
  const { value, setValue } = useField<string>({ path })
  const flagPath = path.includes('.') ? path.replace(/[^.]+$/, savedFlag) : savedFlag
  const saved = useFormFields(([fields]) => Boolean(fields[flagPath]?.value))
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
          placeholder={saved ? '•••••••• (saved, type to change)' : (emptyHint ?? 'Mailbox password or app password')}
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
        {saved ? (savedHint ?? '✓ A password is saved (encrypted). Leave empty to keep it.') : 'Nothing saved yet.'}
      </div>
    </div>
  )
}
