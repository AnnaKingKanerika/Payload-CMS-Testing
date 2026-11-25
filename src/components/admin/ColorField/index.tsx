'use client'

import type { TextFieldClientComponent } from 'payload'
import { FieldDescription, FieldLabel, useField } from '@payloadcms/ui'
import React from 'react'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * A colour as a hex code (#ffb100): a swatch that opens the browser's colour picker, the code to
 * type or paste, and "Default" to clear it (the block's own colour is used). Stored as text.
 */
export const ColorField: TextFieldClientComponent = ({ field, path, readOnly }) => {
  const { value, setValue } = useField<string>({ path: path ?? field.name })
  const valid = Boolean(value && HEX.test(value))
  const description = field.admin?.description
  return (
    <div className="field-type text kc-color-field" style={{ marginBottom: 'var(--base)' }}>
      <FieldLabel label={field.label} path={path} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          aria-label={`${typeof field.label === 'string' ? field.label : field.name}: pick a colour`}
          disabled={readOnly}
          onChange={(e) => setValue(e.target.value)}
          style={{ width: 40, height: 36, padding: 2, border: '1px solid var(--theme-elevation-150)', borderRadius: 4, background: 'none', cursor: 'pointer' }}
          type="color"
          value={valid ? (value as string) : '#ffffff'}
        />
        <input
          disabled={readOnly}
          onChange={(e) => setValue(e.target.value.trim() || null)}
          placeholder="Default"
          style={{ width: 120 }}
          type="text"
          value={value ?? ''}
        />
        {value ? (
          <button className="btn btn--style-secondary btn--size-small" disabled={readOnly} onClick={() => setValue(null)} style={{ margin: 0 }} type="button">
            Default
          </button>
        ) : null}
      </div>
      {value && !valid ? <div className="field-error" style={{ color: 'var(--theme-error-500)', fontSize: 12 }}>Use a hex code such as #ffb100.</div> : null}
      {description ? <FieldDescription description={description} path={path ?? field.name} /> : null}
    </div>
  )
}
