'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './index.scss'

type Placed = { collection: string; type: string; id: number; title: string; status: string | null; how: string; view: string | null; edit: string }
type Submitted = { path: string | null; page: string | null; count: number; last: string }
type Usage = { placed: Placed[]; submitted: Submitted[] }

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * A form's edit screen, sidebar: the pages, posts and templates the form is on, and the
 * pages its submissions came from (src/app/(frontend)/next/form-usage).
 */
export function FormPages() {
  const { id, lastUpdateTime } = useDocumentInfo()
  const [usage, setUsage] = useState<Usage | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const [allPlaced, setAllPlaced] = useState(false)
  // Folded or open, remembered in this browser.
  const [open, setOpen] = useState(true)
  useEffect(() => setOpen(localStorage.getItem('kc-form-pages-open') !== '0'), [])
  const toggle = () =>
    setOpen((o) => {
      localStorage.setItem('kc-form-pages-open', o ? '0' : '1')
      return !o
    })
  // Submissions date filter: a preset or a custom range.
  const [range, setRange] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  useEffect(() => {
    if (!id) return
    setError(null)
    const q = new URLSearchParams({ id: String(id) })
    const ymd = (d: Date) => d.toISOString().slice(0, 10)
    if (range === 'custom') {
      if (from) q.set('from', from)
      if (to) q.set('to', to)
    } else if (range !== 'all') {
      const d = new Date()
      if (range === 'year') d.setMonth(0, 1)
      else d.setDate(d.getDate() - Number(range) + 1)
      q.set('from', ymd(d))
    }
    fetch(`/next/form-usage?${q}`, { credentials: 'include', cache: 'no-store' })
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json().catch(() => null))?.error || `HTTP ${r.status}`))))
      .then(setUsage)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
  }, [id, lastUpdateTime, range, from, to])

  if (!id) return null
  const submitted = usage?.submitted ?? []
  const shown = all ? submitted : submitted.slice(0, 10)
  const placed = usage?.placed ?? []
  const shownPlaced = allPlaced ? placed : placed.slice(0, 15)

  return (
    <div className="kc-form-pages">
      <button aria-expanded={open} className="kc-form-pages__title kc-form-pages__toggle" onClick={toggle} type="button">
        <span>Pages with this form</span>
        <span aria-hidden="true" className={`kc-form-pages__chevron${open ? ' is-open' : ''}`}>
          ▾
        </span>
      </button>
      {!open ? null : (
        <>
      {error ? <p className="kc-form-pages__muted">Could not load: {error}</p> : null}
      {!usage && !error ? <p className="kc-form-pages__muted">Looking for pages…</p> : null}
      {usage ? (
        <>
          <p className="kc-form-pages__head">Placed on ({usage.placed.length})</p>
          {usage.placed.length ? (
            <ul>
              {shownPlaced.map((p) => (
                <li key={`${p.collection}-${p.id}`}>
                  <a href={p.edit} title={`Edit (${p.how})`}>
                    {p.title}
                  </a>
                  <span className="kc-form-pages__meta">
                    {p.how.startsWith('Through') ? `${p.type} · ${p.how.replace('Through the template', 'via')}` : p.type}
                    {p.status === 'draft' ? ' · draft' : ''}
                    {p.view ? (
                      <>
                        {' · '}
                        <a href={p.view} rel="noreferrer" target="_blank">
                          view
                        </a>
                      </>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="kc-form-pages__muted">Not placed by name or Form block. Pages that show it through a template or a Reusable Container are listed too.</p>
          )}

          {placed.length > 15 ? (
            <button className="kc-form-pages__more" onClick={() => setAllPlaced((a) => !a)} type="button">
              {allPlaced ? 'Show fewer' : `Show all ${placed.length}`}
            </button>
          ) : null}

          <div className="kc-form-pages__filter">
            <label>
              <span>Submissions from</span>
              <select onChange={(e) => setRange(e.target.value)} value={range}>
                <option value="all">All time</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="year">This year</option>
                <option value="custom">Custom dates…</option>
              </select>
            </label>
            {range === 'custom' ? (
              <div className="kc-form-pages__dates">
                <input aria-label="From" onChange={(e) => setFrom(e.target.value)} type="date" value={from} />
                <span>to</span>
                <input aria-label="To" onChange={(e) => setTo(e.target.value)} type="date" value={to} />
              </div>
            ) : null}
          </div>
          <p className="kc-form-pages__head">Submissions came from ({submitted.length} {submitted.length === 1 ? 'page' : 'pages'})</p>
          {submitted.length ? (
            <ul>
              {shown.map((s) => (
                <li key={s.path ?? 'none'}>
                  {s.path ? (
                    <a href={s.path} rel="noreferrer" target="_blank" title={s.page ?? undefined}>
                      {s.path === '/' ? '/ (home)' : s.path}
                    </a>
                  ) : (
                    <span className="kc-form-pages__muted">No page recorded</span>
                  )}
                  <span className="kc-form-pages__meta">
                    {s.count} {s.count === 1 ? 'submission' : 'submissions'} · last {fmtDate(s.last)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="kc-form-pages__muted">No submissions yet.</p>
          )}
          {submitted.length > 10 ? (
            <button className="kc-form-pages__more" onClick={() => setAll((a) => !a)} type="button">
              {all ? 'Show fewer' : `Show all ${submitted.length}`}
            </button>
          ) : null}
          {submitted.length ? (
            // Every entry of this form as a CSV file for Excel, one column per question (administrators and editors).
            <a
              className="kc-form-pages__export"
              href={`/next/form-entries-csv?${new URLSearchParams({ where: JSON.stringify({ form: { equals: id } }), tz: String(new Date().getTimezoneOffset()) }).toString()}`}
            >
              Export submissions (CSV)
            </a>
          ) : null}
        </>
      ) : null}
        </>
      )}
    </div>
  )
}
