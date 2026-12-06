'use client'

import { toast } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'
import React, { useEffect, useState } from 'react'

type Category = { id: number; name: string }

/** The categories, loaded once for every row of the list. */
let loading: Promise<Category[]> | null = null
const loadCategories = (fresh = false): Promise<Category[]> => {
  if (!loading || fresh)
    loading = fetch('/api/form-categories?limit=500&depth=0&sort=name&select[name]=true', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((r: { docs?: Category[] }) => r.docs ?? [])
      .catch(() => [])
  return loading
}
const listeners = new Set<(c: Category[]) => void>()

const NEW = '__new__'

/**
 * Category column of All Forms: a dropdown in each row that saves the form's category straight
 * away, without opening the form. "+ New category…" adds one (Payload Form → Form Categories)
 * and assigns it.
 */
export function FormCategoryCell({ cellData, rowData }: DefaultCellComponentProps) {
  const id = (rowData as { id?: number })?.id
  const initial = cellData && typeof cellData === 'object' ? (cellData as { id: number }).id : (cellData as number | null | undefined)
  const [value, setValue] = useState<string>(initial != null ? String(initial) : '')
  const [categories, setCategories] = useState<Category[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let live = true
    void loadCategories().then((c) => live && setCategories(c))
    const onChange = (c: Category[]) => setCategories(c)
    listeners.add(onChange)
    return () => {
      live = false
      listeners.delete(onChange)
    }
  }, [])

  const save = async (next: string) => {
    if (id == null) return
    let target = next
    if (next === NEW) {
      const name = window.prompt('Name of the new category')?.trim()
      if (!name) return
      const res = await fetch('/api/form-categories', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const body = (await res.json().catch(() => ({}))) as { doc?: Category; errors?: { message?: string }[] }
      if (!res.ok || !body.doc) {
        toast.error(body.errors?.[0]?.message ?? 'The category could not be created.')
        return
      }
      const all = await loadCategories(true)
      listeners.forEach((l) => l(all))
      target = String(body.doc.id)
    }
    const before = value
    setValue(target)
    setSaving(true)
    const res = await fetch(`/api/forms/${id}?depth=0`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: target ? Number(target) : null }),
    }).catch(() => null)
    setSaving(false)
    if (!res?.ok) {
      setValue(before)
      toast.error('The category could not be saved.')
      return
    }
    const name = categories.find((c) => String(c.id) === target)?.name
    toast.success(target ? `Category set${name ? `: ${name}` : ''}` : 'Category removed')
  }

  return (
    <select
      aria-label="Category"
      disabled={saving}
      onChange={(e) => void save(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      style={{
        background: 'var(--theme-input-bg, var(--theme-elevation-0))',
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: 4,
        color: value ? 'var(--theme-text)' : 'var(--theme-elevation-500)',
        maxWidth: 220,
        opacity: saving ? 0.6 : 1,
        padding: '0.3rem 0.5rem',
      }}
      value={value}
    >
      <option value="">— No category —</option>
      {categories.map((c) => (
        <option key={c.id} value={String(c.id)}>
          {c.name}
        </option>
      ))}
      <option value={NEW}>+ New category…</option>
    </select>
  )
}
