'use client'

import { useRowLabel } from '@payloadcms/ui'
import React from 'react'

/**
 * Collapsed array rows show their own name ("Products", "AI Services", "LinkedIn")
 * instead of "Row 01". Uses the first filled of: tab title, label, heading, title, name, platform, value, quote, text.
 */
export function RowLabel() {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>()
  const name = ['tabLabel', 'label', 'heading', 'title', 'name', 'platform', 'value', 'quote', 'text']
    .map((key) => data?.[key])
    .find((v): v is string => typeof v === 'string' && v.trim().length > 0)
  return <span>{name ?? `Item ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`}</span>
}
