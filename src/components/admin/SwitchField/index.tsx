'use client'

import type { CheckboxFieldClientComponent } from 'payload'

import { useField, useFormFields } from '@payloadcms/ui'
import React, { useEffect } from 'react'

import '../CustomCodeToggle/index.scss'
import './index.scss'

/**
 * A checkbox field drawn as an on / off switch (same look as the Custom Codes list switch).
 * `admin.custom.requires: '<sibling field>'` locks it off until that field has a value
 * (and turns it off when that value is removed).
 */
export const SwitchField: CheckboxFieldClientComponent = ({ field, path, readOnly }) => {
  const own = path ?? field.name
  const { value, setValue, showError, errorMessage } = useField<boolean>({ path: own })
  const requires = (field.admin?.custom as { requires?: string } | undefined)?.requires
  const needPath = requires ? own.replace(/[^.]+$/, requires) : null
  const ready = useFormFields(([fields]) => (needPath ? Boolean(fields[needPath]?.value) : true))
  const on = Boolean(value) && ready
  useEffect(() => {
    if (!ready && value) setValue(false)
  }, [ready, value, setValue])
  const label = typeof field.label === 'string' ? field.label : field.name
  const description = typeof field.admin?.description === 'string' ? field.admin.description : null
  return (
    // Its width inside a row (admin.width), as Payload's own fields do (mergeFieldStyles).
    <div
      className="kc-switch-field"
      style={(field.admin?.width ? { '--field-width': field.admin.width } : { flex: '1 1 auto' }) as React.CSSProperties}
    >
      <button
        aria-checked={on}
        className={`kc-code-toggle${on ? ' kc-code-toggle--on' : ''}`}
        disabled={readOnly || !ready}
        onClick={() => setValue(!on)}
        role="switch"
        type="button"
      >
        <span className="kc-code-toggle__track">
          <span className="kc-code-toggle__thumb" />
        </span>
        <span className="kc-switch-field__label">{label}</span>
      </button>
      {showError && errorMessage ? <p className="kc-switch-field__error">{errorMessage}</p> : null}
      {description ? <p className="kc-switch-field__help">{description}</p> : null}
    </div>
  )
}
