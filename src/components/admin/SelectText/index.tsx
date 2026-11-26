'use client'

import type { TextFieldClientComponent } from 'payload'

import { SelectInput, useField } from '@payloadcms/ui'
import React from 'react'

/**
 * A text field shown as a dropdown (admin.components.Field): the value stays plain text in the
 * database, the choices come from the field's admin.custom.options ([{ label, value }]).
 */
export const SelectText: TextFieldClientComponent = (props) => {
  const { field, path } = props
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const options = ((field.admin?.custom as { options?: { label: string; value: string }[] } | undefined)?.options ?? []).map((o) => ({
    label: o.label,
    value: o.value,
  }))
  const label = typeof field.label === 'string' ? field.label : field.name
  return (
    <div className="field-type select">
      <SelectInput
        description={field.admin?.description as string | undefined}
        isClearable
        label={label}
        name={field.name}
        onChange={(option) => {
          const v = option && !Array.isArray(option) ? String((option as { value: unknown }).value ?? '') : ''
          setValue(v || null)
        }}
        options={options}
        path={path}
        showError={showError}
        value={value ?? ''}
      />
      {showError && errorMessage ? <div className="field-error">{errorMessage}</div> : null}
    </div>
  )
}
