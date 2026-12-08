'use client'

import { useRowLabel } from '@payloadcms/ui'
import React from 'react'

/** "More schemas" row title: its name, the types / addresses it is assigned to, and "off" when switched off. */
export function SchemaRuleLabel() {
  const { data, rowNumber } = useRowLabel<{ name?: string; active?: boolean; contentTypes?: string[]; includePaths?: string }>()
  const where = [...(data?.contentTypes ?? []), ...String(data?.includePaths ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)]
  return (
    <span>
      {data?.name || `Schema ${String((rowNumber ?? 0) + 1).padStart(2, '0')}`}
      <span style={{ opacity: 0.6 }}>{where.length ? ` · ${where.join(', ')}` : ' · every page'}</span>
      {data?.active === false ? <span style={{ opacity: 0.6 }}> · off</span> : null}
    </span>
  )
}
