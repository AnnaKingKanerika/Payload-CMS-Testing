'use client'

import type { DefaultCellComponentProps } from 'payload'

import React from 'react'

/** List cell of a checkbox: "✓ Yes" when ticked, "—" otherwise (Payload shows a raw true / false). */
export function BooleanCell({ cellData }: DefaultCellComponentProps) {
  return cellData ? (
    <span style={{ color: '#00a32a', fontWeight: 600 }}>✓ Yes</span>
  ) : (
    <span aria-label="No" style={{ color: '#a7aaad' }}>
      —
    </span>
  )
}
