'use client'

import type { DefaultCellComponentProps } from 'payload'
import React from 'react'

/**
 * Form column of Submissions: the form's title, or for an entry whose form was deleted from All
 * Forms, the form name saved on the entry (formName), marked "deleted".
 */
export function SubmissionFormCell({ cellData, rowData }: DefaultCellComponentProps) {
  const row = rowData as { formName?: string | null }
  const title = cellData && typeof cellData === 'object' ? (cellData as { title?: string }).title : undefined
  if (title || (cellData != null && row.formName)) return <span>{title ?? row.formName}</span>
  if (row.formName)
    return (
      <span>
        {row.formName} <span style={{ color: 'var(--theme-elevation-500)', fontSize: '0.85em' }}>(deleted)</span>
      </span>
    )
  return <span style={{ color: 'var(--theme-elevation-400)' }}>—</span>
}
