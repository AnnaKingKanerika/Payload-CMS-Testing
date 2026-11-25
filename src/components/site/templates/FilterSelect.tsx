'use client'

import { useRouter } from 'next/navigation'
import React from 'react'

type Option = { label: string; value: string; href: string }

/** A filter dropdown of a listing page ("All Services", "All Business Functions"): choosing opens the filtered list. */
export function FilterSelect({
  options,
  value,
  allLabel,
  allHref,
  label,
}: {
  options: Option[]
  value: string
  allLabel: string
  allHref: string
  label: string
}) {
  const router = useRouter()
  return (
    <label className="bl-select">
      <span className="bl-sr">{label}</span>
      <select
        onChange={(e) => router.push(options.find((o) => o.value === e.target.value)?.href ?? allHref, { scroll: false })}
        value={value}
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
