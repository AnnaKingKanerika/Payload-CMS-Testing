'use client'

import { useListQuery } from '@payloadcms/ui'
import type { Where } from 'payload'
import React, { useEffect, useMemo, useState } from 'react'

import './index.scss'

type FormOption = { id: number; title: string }
type Range = 'all' | 'today' | 'yesterday' | '7' | '30' | '180' | '365' | 'custom'

const RANGES: [Range, string][] = [
  ['all', 'All Time'],
  ['today', 'Today'],
  ['yesterday', 'Yesterday'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
  ['180', 'Last 6 months'],
  ['365', 'Last 12 months'],
  ['custom', 'Custom…'],
]

type Status = '' | 'new' | 'read' | 'spam'

/** Quick views above the list (WordPress Flamingo / Elementor): All | New | Read | Spam. */
const STATUSES: [Status, string][] = [
  ['', 'All'],
  ['new', 'New'],
  ['read', 'Read'],
  ['spam', 'Spam'],
]

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const toInput = (iso?: string) => (iso ? iso.slice(0, 10) : '')

/** From / to (to is exclusive) of a range, in the browser's own time zone. */
function bounds(range: Range, from: string, to: string): { gte?: string; lt?: string } {
  const today = startOfDay(new Date())
  switch (range) {
    case 'today':
      return { gte: today.toISOString() }
    case 'yesterday':
      return { gte: addDays(today, -1).toISOString(), lt: today.toISOString() }
    case '7':
    case '30':
    case '180':
    case '365':
      return { gte: addDays(today, -Number(range) + 1).toISOString() }
    case 'custom':
      return {
        gte: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
        lt: to ? addDays(new Date(`${to}T00:00:00`), 1).toISOString() : undefined,
      }
    default:
      return {}
  }
}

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
 * WordPress / Elementor style filters above Payload Form → Submissions: status quick views
 * (All | New | Read | Spam, with counts), a Form dropdown and a date
 * range (All Time, Today, Last 7 days… or Custom). They set the list's own filter, so paging,
 * sorting, search and export follow them. Other filters (Payload's Filters button) are kept.
 */
export function SubmissionFilters() {
  const { query, refineListData } = useListQuery()
  const [forms, setForms] = useState<FormOption[]>([])
  // Titles of deleted forms that still have entries (the entries' saved Form name).
  const [deleted, setDeleted] = useState<string[]>([])
  const current = useMemo(() => conditions(query?.where as Where | undefined), [query?.where])

  // The dropdown's value: a form's id, or "name:<title>" for a deleted form.
  const formId = useMemo(() => {
    const c = current.find((w) => 'form' in w) as { form?: { equals?: unknown } } | undefined
    if (c?.form?.equals != null) return String(c.form.equals)
    const n = current.find((w) => 'formName' in w) as { formName?: { equals?: unknown } } | undefined
    return n?.formName?.equals != null ? `name:${String(n.formName.equals)}` : ''
  }, [current])
  const status = useMemo(() => {
    const c = current.find((w) => 'status' in w) as { status?: { equals?: unknown } } | undefined
    return (typeof c?.status?.equals === 'string' ? c.status.equals : '') as Status
  }, [current])
  const dates = useMemo(() => {
    const out: { gte?: string; lt?: string } = {}
    for (const w of current) {
      const c = (w as { createdAt?: Record<string, string> }).createdAt
      if (c?.greater_than_equal) out.gte = c.greater_than_equal
      if (c?.less_than) out.lt = c.less_than
    }
    return out
  }, [current])

  const [range, setRange] = useState<Range>(dates.gte || dates.lt ? 'custom' : 'all')
  const [from, setFrom] = useState(toInput(dates.gte))
  const [to, setTo] = useState(dates.lt ? toInput(addDays(new Date(dates.lt), -1).toISOString()) : '')

  // How many entries each quick view holds (all forms, all dates).
  const [counts, setCounts] = useState<Partial<Record<Status, number>>>({})
  useEffect(() => {
    for (const [s] of STATUSES) {
      const where = s ? `&where[status][equals]=${s}` : ''
      fetch(`/api/form-entries?limit=1&depth=0&select[id]=true${where}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { totalDocs?: number } | null) => {
          if (typeof d?.totalDocs === 'number') setCounts((c) => ({ ...c, [s]: d.totalDocs }))
        })
        .catch(() => undefined)
    }
  }, [])

  useEffect(() => {
    fetch('/api/forms?limit=500&depth=0&sort=title&select[title]=true', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((d: { docs: FormOption[] }) => setForms(d.docs))
      .catch(() => undefined)
    fetch('/api/form-entries?limit=5000&depth=0&pagination=false&where[form][exists]=false&where[formName][exists]=true&select[formName]=true', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((d: { docs: { formName?: string | null }[] }) =>
        setDeleted([...new Set(d.docs.map((e) => e.formName).filter((n): n is string => Boolean(n)))].sort((a, b) => a.localeCompare(b))),
      )
      .catch(() => undefined)
  }, [])

  const apply = (next: { form?: string; range?: Range; from?: string; to?: string; status?: Status }) => {
    const f = next.form ?? formId
    const r = next.range ?? range
    const s = next.status ?? status
    const b = bounds(r, next.from ?? from, next.to ?? to)
    // Keep any other filter; replace only the form, date and status conditions.
    const others = current.filter((w) => !('form' in w) && !('formName' in w) && !('createdAt' in w) && !('status' in w))
    const and: Where[] = [
      ...others,
      ...(s ? [{ status: { equals: s } }] : []),
      ...(f.startsWith('name:') ? [{ formName: { equals: f.slice(5) } }] : f ? [{ form: { equals: Number(f) } }] : []),
      ...(b.gte ? [{ createdAt: { greater_than_equal: b.gte } }] : []),
      ...(b.lt ? [{ createdAt: { less_than: b.lt } }] : []),
    ]
    void refineListData({ where: and.length ? { and } : {}, page: 1 } as never)
  }

  /**
   * Export CSV: the entries the list shows now (its filters and search), one column per question
   * (src/app/(frontend)/next/form-entries-csv). Times in this browser's time zone.
   */
  const exportCsv = () => {
    const parts: Where[] = []
    if (query?.where && Object.keys(query.where).length) parts.push(query.where as Where)
    const search = typeof query?.search === 'string' ? query.search.trim() : ''
    // The list's search box (its searchable fields: name, email, page, form name).
    if (search) parts.push({ or: ['name', 'email', 'page', 'formName'].map((f) => ({ [f]: { like: search } })) })
    const where = parts.length > 1 ? { and: parts } : parts[0]
    const p = new URLSearchParams({ tz: String(new Date().getTimezoneOffset()) })
    if (where) p.set('where', JSON.stringify(where))
    window.location.href = `/next/form-entries-csv?${p.toString()}`
  }

  return (
    <div className="kc-subfilters">
      <ul aria-label="Status" className="kc-subfilters__views">
        {STATUSES.map(([v, l]) => (
          <li key={v || 'all'}>
            <button
              aria-current={status === v ? 'true' : undefined}
              className={`kc-subfilters__view${status === v ? ' is-current' : ''}`}
              onClick={() => apply({ status: v })}
              type="button"
            >
              {l}
              {typeof counts[v] === 'number' ? <span className="kc-subfilters__count"> ({counts[v]})</span> : null}
            </button>
          </li>
        ))}
      </ul>
      <select aria-label="Form" className="kc-subfilters__select" onChange={(e) => apply({ form: e.target.value })} value={formId}>
        <option value="">All Forms</option>
        {forms.map((f) => (
          <option key={f.id} value={String(f.id)}>
            {f.title}
          </option>
        ))}
        {deleted.length ? (
          <optgroup label="Deleted forms">
            {deleted.map((n) => (
              <option key={n} value={`name:${n}`}>
                {n}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
      <select
        aria-label="Date"
        className="kc-subfilters__select"
        onChange={(e) => {
          const r = e.target.value as Range
          setRange(r)
          if (r !== 'custom') apply({ range: r })
        }}
        value={range}
      >
        {RANGES.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      {range === 'custom' ? (
        <span className="kc-subfilters__custom">
          <input aria-label="From" onChange={(e) => setFrom(e.target.value)} type="date" value={from} />
          <span>to</span>
          <input aria-label="To" onChange={(e) => setTo(e.target.value)} type="date" value={to} />
          <button className="kc-subfilters__apply" onClick={() => apply({})} type="button">
            Apply
          </button>
        </span>
      ) : null}
      {formId || range !== 'all' ? (
        <button
          className="kc-subfilters__clear"
          onClick={() => {
            setRange('all')
            setFrom('')
            setTo('')
            apply({ form: '', range: 'all', from: '', to: '' })
          }}
          type="button"
        >
          Clear filters
        </button>
      ) : null}
      <button
        className="kc-subfilters__export"
        onClick={exportCsv}
        title="Download the entries shown (current form, status, date and search) as a CSV file for Excel, one column per question."
        type="button"
      >
        Export CSV
      </button>
    </div>
  )
}
