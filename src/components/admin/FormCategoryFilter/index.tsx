'use client'

import { useListQuery } from '@payloadcms/ui'
import type { Where } from 'payload'
import React, { useEffect, useMemo, useState } from 'react'

type Category = { id: number; name: string }

/** Every condition in a where query, however Payload nested it (and / or). */
function conditions(where: Where | undefined): Where[] {
  if (!where) return []
  const out: Where[] = []
  for (const [key, value] of Object.entries(where)) {
    if ((key === 'and' || key === 'or') && Array.isArray(value)) value.forEach((w) => out.push(...conditions(w as Where)))
    else out.push({ [key]: value } as Where)
  }
  return out
}

/**
 * Category dropdown above All Forms (Payload Form → Form Categories): shows only that category's
 * forms, or the forms without one. It sets the list's own filter, so paging, search and the
 * Filters button keep working.
 */
export function FormCategoryFilter() {
  const { query, refineListData } = useListQuery()
  const [categories, setCategories] = useState<Category[]>([])
  const current = useMemo(() => conditions(query?.where as Where | undefined), [query?.where])
  const selected = useMemo(() => {
    const c = current.find((w) => 'category' in w) as { category?: { equals?: unknown; exists?: unknown } } | undefined
    if (c?.category?.exists === false || c?.category?.exists === 'false') return 'none'
    return c?.category?.equals != null ? String(c.category.equals) : ''
  }, [current])

  useEffect(() => {
    fetch('/api/form-categories?limit=200&depth=0&sort=name&select[name]=true', { credentials: 'include' })
      .then((r) => r.json())
      .then((r: { docs?: Category[] }) => setCategories(r.docs ?? []))
      .catch(() => setCategories([]))
  }, [])

  const choose = (value: string) => {
    const others = current.filter((w) => !('category' in w))
    const mine: Where[] = value === 'none' ? [{ category: { exists: false } }] : value ? [{ category: { equals: Number(value) } }] : []
    const all = [...others, ...mine]
    void refineListData({ page: 1, where: all.length ? { and: all } : {} } as never)
  }

  return (
    <div style={{ alignItems: 'center', display: 'flex', gap: '0.6rem', margin: '0 0 1rem' }}>
      <label htmlFor="kc-form-category" style={{ fontWeight: 600 }}>
        Category
      </label>
      <select
        id="kc-form-category"
        onChange={(e) => choose(e.target.value)}
        style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 4, minWidth: 220, padding: '0.4rem 0.6rem' }}
        value={selected}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={String(c.id)}>
            {c.name}
          </option>
        ))}
        <option value="none">No category</option>
      </select>
    </div>
  )
}
