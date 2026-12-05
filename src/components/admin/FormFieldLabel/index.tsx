'use client'

import { Pill, useRowLabel } from '@payloadcms/ui'
import React from 'react'

/**
 * Header of a field row in a form's Fields (All Forms → a form): number, type and the field's own
 * label, e.g. "03 Text Area Message", instead of an "Untitled" name box.
 */
export function FormFieldLabel({ typeLabel }: { typeLabel?: string }) {
  const { data, rowNumber } = useRowLabel<{ label?: string | null; name?: string | null }>()
  const title = data?.label?.trim() || data?.name?.trim() || ''
  return (
    <span style={{ alignItems: 'center', display: 'inline-flex', gap: '0.6rem' }}>
      <span className="blocks-field__block-number">{String((rowNumber ?? 0) + 1).padStart(2, '0')}</span>
      <Pill pillStyle="white" size="small">
        {typeLabel}
      </Pill>
      {title ? <span>{title}</span> : <span style={{ opacity: 0.5 }}>No label yet</span>}
      {data?.name ? <code style={{ fontSize: '0.75rem', opacity: 0.6 }}>{`{{${data.name}}}`}</code> : null}
    </span>
  )
}

/** Header of an email in Email notifications: "To: … · Subject". */
export function EmailRowLabel() {
  const { data, rowNumber } = useRowLabel<{ emailTo?: string | null; subject?: string | null }>()
  const parts = [data?.emailTo ? `To: ${data.emailTo}` : '', data?.subject ?? ''].filter(Boolean)
  return <span>{parts.length ? parts.join(' · ') : `Email ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`}</span>
}
