'use client'

import { Gutter, Link, toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import { RESET_HITS_HEADER } from '../../../lib/redirects/tags'
import { HelpGuide } from '../HelpGuide'
import { LocalTime } from '../LocalTime'
import { WpImport } from './WpImport'
import '../ListView/index.scss'
import './index.scss'

export type RedirectRow = {
  id: number
  from: string
  to: string | null
  /** Points at a page / post: its title (the New URL is that page's address). */
  toPage: string | null
  /** Points at a page / post that is deleted or in the Trash ("missing"), or not published ("draft"). */
  targetStatus: 'missing' | 'draft' | null
  /** "301", "302", "307", "308" or "410" (Gone: no New URL). */
  code: string
  isPattern: boolean
  /** The "Active" switch: false = kept but not applied by the website. */
  active: boolean
  note: string | null
  pos: number
  hits: number
  /** Last time the website served it (ISO, shown in the user's time zone); empty: never. */
  lastAccess: string
}

export type RedirectsData = {
  rows: RedirectRow[]
  totalDocs: number
  totalPages: number
  query: { s: string; match: string; code: string; status: string; sort: string; paged: number }
  counts: { all: number; regex: number; inactive: number }
  canCreate: boolean
  canDelete: boolean
  canUpdate: boolean
}

const cls = 'kc-wplist'
const BASE = '/admin/collections/redirects'

/** Code column / filter: the number with what it does. */
const CODE_LABELS: Record<string, string> = {
  '301': '301 (permanent)',
  '302': '302 (temporary)',
  '307': '307 (temporary)',
  '308': '308 (permanent)',
  '410': '410 (gone)',
}

/** Payload's bulk answer: { docs, errors }. A rule refused by the checks (e.g. a clash) is an error. */
type BulkResult = { docs?: unknown[]; errors?: { message?: string }[]; message?: string }

export function RedirectsClient({ data, menu }: { data: RedirectsData; menu?: React.ReactNode[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState(false)
  const [bulk, setBulk] = useState('')
  const [match, setMatch] = useState(data.query.match)
  const [code, setCode] = useState(data.query.code)
  const [status, setStatus] = useState(data.query.status)
  const [pageInput, setPageInput] = useState(String(data.query.paged))
  const { query } = data

  useEffect(() => {
    setSelected(new Set())
    setPageInput(String(query.paged))
  }, [query.paged, query.s, query.match, query.code, query.status, query.sort])

  const href = (patch: Partial<RedirectsData['query']>) => {
    const next = { ...query, ...patch }
    const p = new URLSearchParams()
    if (next.s) p.set('s', next.s)
    if (next.match !== 'all') p.set('match', next.match)
    if (next.code !== 'all') p.set('code', next.code)
    if (next.status !== 'all') p.set('status', next.status)
    if (next.sort !== '-createdAt') p.set('sort', next.sort)
    if (next.paged > 1) p.set('paged', String(next.paged))
    const qs = p.toString()
    return qs ? `${BASE}?${qs}` : BASE
  }
  const go = (patch: Partial<RedirectsData['query']>) => router.push(href({ paged: 1, ...patch }))

  const remove = async (ids: number[]) => {
    if (!ids.length) return
    if (!window.confirm(ids.length === 1 ? 'Delete this redirect?' : `Delete ${ids.length} redirects?`)) return
    setBusy(true)
    try {
      const qs = ids.map((id, i) => `where[id][in][${i}]=${id}`).join('&')
      const r = await fetch(`/api/redirects?${qs}`, { method: 'DELETE', credentials: 'include' })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      toast.success(ids.length === 1 ? 'Redirect deleted.' : `${ids.length} redirects deleted.`)
      setSelected(new Set())
      router.refresh()
    } catch (e) {
      toast.error(`Could not delete: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  /**
   * Bulk update of the selected rules (PATCH /api/redirects?where[id][in]=…): Activate / Deactivate set
   * "Active"; Reset hits sets Hits to 0 (allowed only with RESET_HITS_HEADER, see lib/redirects/fields.ts).
   */
  const patch = async (ids: number[], body: Record<string, unknown>, done: (n: number) => string, headers: Record<string, string> = {}) => {
    if (!ids.length) return
    setBusy(true)
    try {
      const qs = ids.map((id, i) => `where[id][in][${i}]=${id}`).join('&')
      const r = await fetch(`/api/redirects?${qs}&depth=0`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      })
      const res = (await r.json().catch(() => ({}))) as BulkResult
      const ok = res.docs?.length ?? 0
      const failed = res.errors ?? []
      if (ok) toast.success(done(ok))
      if (failed.length) toast.error(`${failed.length} not changed: ${failed.map((e) => e.message).filter(Boolean).join(' ') || `HTTP ${r.status}`}`)
      if (!ok && !failed.length && !r.ok) throw new Error(res.message || `HTTP ${r.status}`)
      setSelected(new Set())
      setBulk('')
      router.refresh()
    } catch (e) {
      toast.error(`Could not update: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }
  const plural = (n: number) => (n === 1 ? '1 redirect' : `${n} redirects`)
  const applyBulk = () => {
    const ids = [...selected]
    if (bulk === 'delete') return remove(ids)
    if (bulk === 'activate') return patch(ids, { enabled: true }, (n) => `${plural(n)} activated.`)
    if (bulk === 'deactivate') return patch(ids, { enabled: false }, (n) => `${plural(n)} deactivated.`)
    if (bulk === 'reset-hits') {
      if (!window.confirm(`Reset the hit count of ${plural(ids.length)} to 0?`)) return
      return patch(ids, { hits: 0 }, (n) => `Hits reset for ${plural(n)}.`, { [RESET_HITS_HEADER]: '1' })
    }
  }

  const allChecked = data.rows.length > 0 && data.rows.every((r) => selected.has(r.id))
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(data.rows.map((r) => r.id)))
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  /** Column header link: first click sorts (numbers and dates: highest first), the next click reverses. */
  const sortLink = (key: 'from' | 'position' | 'hits' | 'lastAccess', label: string) => {
    const active = query.sort.replace('-', '') === key
    const desc = query.sort.startsWith('-')
    const next = active ? (desc ? key : `-${key}`) : key === 'from' || key === 'position' ? key : `-${key}`
    return (
      <Link className={active ? `${cls}__sort--active` : undefined} href={href({ sort: next, paged: 1 })} prefetch={false}>
        {label}
        <span aria-hidden="true" className={`${cls}__sort-icon`}>
          {active ? (desc ? ' ▼' : ' ▲') : ''}
        </span>
      </Link>
    )
  }

  const nav = (position: 'top' | 'bottom') => {
    const page = query.paged
    const last = data.totalPages
    return (
      <div className={`${cls}__nav ${cls}__nav--${position}`}>
        <div className={`${cls}__nav-left`}>
          {data.canDelete || data.canUpdate ? (
            <div className={`${cls}__group`}>
              <select aria-label="Bulk actions" onChange={(e) => setBulk(e.target.value)} value={bulk}>
                <option value="">Bulk actions</option>
                {data.canUpdate ? (
                  <>
                    <option value="activate">Activate</option>
                    <option value="deactivate">Deactivate</option>
                    <option value="reset-hits">Reset hits</option>
                  </>
                ) : null}
                {data.canDelete ? <option value="delete">Delete</option> : null}
              </select>
              <button
                className={`${cls}__button ${cls}__button--secondary`}
                disabled={busy || !bulk || selected.size === 0}
                onClick={() => void applyBulk()}
                type="button"
              >
                Apply
              </button>
            </div>
          ) : null}
          {position === 'top' ? (
            <div className={`${cls}__group`}>
              <select aria-label="Match type" onChange={(e) => setMatch(e.target.value)} value={match}>
                <option value="all">All match types</option>
                <option value="url">URL only</option>
                <option value="regex">Regex</option>
              </select>
              <select aria-label="Code" onChange={(e) => setCode(e.target.value)} value={code}>
                <option value="all">All codes</option>
                {Object.entries(CODE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <select aria-label="Status" onChange={(e) => setStatus(e.target.value)} value={status}>
                <option value="all">Active and inactive</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <button className={`${cls}__button ${cls}__button--secondary`} onClick={() => go({ match, code, status })} type="button">
                Filter
              </button>
            </div>
          ) : null}
        </div>
        <div className={`${cls}__pages`}>
          <span className={`${cls}__total`}>
            {data.totalDocs.toLocaleString('en-US')} {data.totalDocs === 1 ? 'item' : 'items'}
          </span>
          {last > 1 ? (
            <>
              <button aria-label="First page" className={`${cls}__page-btn`} disabled={page <= 1} onClick={() => router.push(href({ paged: 1 }))} type="button">
                «
              </button>
              <button aria-label="Previous page" className={`${cls}__page-btn`} disabled={page <= 1} onClick={() => router.push(href({ paged: page - 1 }))} type="button">
                ‹
              </button>
              <span className={`${cls}__page-of`}>
                {position === 'top' ? (
                  <input
                    aria-label="Current page"
                    className={`${cls}__page-input`}
                    inputMode="numeric"
                    onChange={(e) => setPageInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') router.push(href({ paged: Math.min(last, Math.max(1, Number(pageInput) || 1)) }))
                    }}
                    value={pageInput}
                  />
                ) : (
                  <span>{page}</span>
                )}{' '}
                of {last.toLocaleString('en-US')}
              </span>
              <button aria-label="Next page" className={`${cls}__page-btn`} disabled={page >= last} onClick={() => router.push(href({ paged: page + 1 }))} type="button">
                ›
              </button>
              <button aria-label="Last page" className={`${cls}__page-btn`} disabled={page >= last} onClick={() => router.push(href({ paged: last }))} type="button">
                »
              </button>
            </>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <Gutter className={`${cls} kc-redirects`}>
      <div className={`${cls}__head`}>
        <h1>Redirections</h1>
        {data.canCreate ? (
          <Link className={`${cls}__button`} href={`${BASE}/create`} prefetch={false}>
            Add redirect
          </Link>
        ) : null}
        {/* WordPress Redirection plugin CSV: preview, then import (WpImport.tsx). */}
        {data.canCreate ? <WpImport /> : null}
        <Link className={`${cls}__button ${cls}__button--secondary`} href="/admin/collections/not-found-log" prefetch={false} title="Addresses visitors opened that have no page">
          404 Log
        </Link>
        {menu?.length ? <div className={`${cls}__plugin-menu`}>{menu}</div> : null}
        <div className="kc-redirects__help">
          <HelpGuide topic="redirects" />
        </div>
      </div>

      <div className={`${cls}__subhead`}>
        <ul className={`${cls}__views`}>
          <li>
            {query.match === 'all' && query.status === 'all' ? (
              <strong>
                All <span className={`${cls}__count`}>({data.counts.all})</span>
              </strong>
            ) : (
              <Link href={href({ match: 'all', status: 'all', paged: 1 })} prefetch={false}>
                All <span className={`${cls}__count`}>({data.counts.all})</span>
              </Link>
            )}
            <span className={`${cls}__sep`}> |</span>
          </li>
          <li>
            {query.match === 'url' ? (
              <strong>
                URL only <span className={`${cls}__count`}>({data.counts.all - data.counts.regex})</span>
              </strong>
            ) : (
              <Link href={href({ match: 'url', paged: 1 })} prefetch={false}>
                URL only <span className={`${cls}__count`}>({data.counts.all - data.counts.regex})</span>
              </Link>
            )}
            <span className={`${cls}__sep`}> |</span>
          </li>
          <li>
            {query.match === 'regex' ? (
              <strong>
                Regex <span className={`${cls}__count`}>({data.counts.regex})</span>
              </strong>
            ) : (
              <Link href={href({ match: 'regex', paged: 1 })} prefetch={false}>
                Regex <span className={`${cls}__count`}>({data.counts.regex})</span>
              </Link>
            )}
          </li>
          {data.counts.inactive > 0 || query.status === 'inactive' ? (
            <li>
              <span className={`${cls}__sep`}>| </span>
              {query.status === 'inactive' ? (
                <strong>
                  Inactive <span className={`${cls}__count`}>({data.counts.inactive})</span>
                </strong>
              ) : (
                <Link href={href({ status: 'inactive', paged: 1 })} prefetch={false}>
                  Inactive <span className={`${cls}__count`}>({data.counts.inactive})</span>
                </Link>
              )}
            </li>
          ) : null}
        </ul>
        <form
          className={`${cls}__search`}
          onSubmit={(e) => {
            e.preventDefault()
            go({ s: String(new FormData(e.currentTarget).get('s') ?? '').trim() })
          }}
          role="search"
        >
          <label className={`${cls}__sr-only`} htmlFor="kc-redirects-search">
            Search URL
          </label>
          <input defaultValue={query.s} id="kc-redirects-search" key={query.s} name="s" placeholder="Old URL, New URL, page title or note" type="search" />
          <button className={`${cls}__button ${cls}__button--secondary`} type="submit">
            Search URL
          </button>
        </form>
      </div>

      {query.s ? (
        <p className={`${cls}__filtered`}>
          Search results for: <strong>{query.s}</strong>{' '}
          <Link href={href({ s: '', paged: 1 })} prefetch={false}>
            Clear
          </Link>
        </p>
      ) : null}

      {nav('top')}

      <div className={`${cls}__table-wrap`}>
        <table className={`${cls}__table kc-redirects__table`}>
          <thead>
            <tr>
              <th className={`${cls}__check`} scope="col">
                <input aria-label="Select all" checked={allChecked} onChange={toggleAll} type="checkbox" />
              </th>
              <th className="kc-redirects__col-url" scope="col">
                {sortLink('from', 'URL')}
              </th>
              <th scope="col">Match Type</th>
              <th scope="col">Action Type</th>
              <th scope="col">Code</th>
              <th className="kc-redirects__num" scope="col">
                {sortLink('position', 'Pos')}
              </th>
              <th className="kc-redirects__num" scope="col">
                {sortLink('hits', 'Hits')}
              </th>
              <th scope="col">{sortLink('lastAccess', 'Last Access')}</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td className={`${cls}__empty`} colSpan={8}>
                  No redirects found.
                </td>
              </tr>
            ) : (
              data.rows.map((r) => (
                <tr
                  className={[selected.has(r.id) ? `${cls}__row--selected` : '', r.active ? '' : 'kc-redirects__row--inactive'].filter(Boolean).join(' ') || undefined}
                  key={r.id}
                >
                  <td className={`${cls}__check`}>
                    <input aria-label={`Select ${r.from}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} type="checkbox" />
                  </td>
                  <td className="kc-redirects__col-url">
                    {r.note ? <span className="kc-redirects__note">{r.note}</span> : null}
                    <Link className="kc-redirects__from" href={`${BASE}/${r.id}`} prefetch={false}>
                      {r.from}
                      {r.active ? null : (
                        <span className="kc-redirects__status kc-redirects__status--inactive" title="Switched off: the website ignores this redirect until it is activated again.">
                          Inactive
                        </span>
                      )}
                    </Link>
                    <span className="kc-redirects__to">
                      {r.code === '410' ? (
                        <span className="kc-redirects__muted">No New URL: visitors get “Gone”</span>
                      ) : (
                        (r.to ?? (r.toPage ? `(${r.toPage})` : '—'))
                      )}
                      {r.targetStatus ? (
                        <span
                          className={`kc-redirects__status kc-redirects__status--${r.targetStatus}`}
                          title={
                            r.targetStatus === 'missing'
                              ? 'The page this redirect points at was deleted or is in the Trash: visitors get no redirect.'
                              : 'The page this redirect points at is not published: visitors land on a page that is not live.'
                          }
                        >
                          {r.targetStatus === 'missing' ? 'target missing' : 'target not live'}
                        </span>
                      ) : null}
                    </span>
                    <div className={`${cls}__row-actions`}>
                      <Link href={`${BASE}/${r.id}`} prefetch={false}>
                        Edit
                      </Link>
                      {data.canDelete ? (
                        <>
                          {' | '}
                          <button className={`${cls}__link ${cls}__link--danger`} disabled={busy} onClick={() => remove([r.id])} type="button">
                            Delete
                          </button>
                        </>
                      ) : null}
                      {!r.isPattern && r.active ? (
                        <>
                          {' | '}
                          <a href={r.from} rel="noopener noreferrer" target="_blank">
                            Check redirect
                          </a>
                        </>
                      ) : null}
                    </div>
                  </td>
                  <td>{r.isPattern ? 'Regex' : 'URL only'}</td>
                  <td>{r.code === '410' ? 'Error (410)' : r.toPage ? 'Redirect to page' : 'Redirect to URL'}</td>
                  <td>
                    <span className={`kc-redirects__code kc-redirects__code--${r.code}`} title={CODE_LABELS[r.code] ?? r.code}>
                      {r.code}
                    </span>
                  </td>
                  <td className="kc-redirects__num">{r.pos}</td>
                  <td className="kc-redirects__num">{r.hits.toLocaleString('en-US')}</td>
                  <td className="kc-redirects__muted">{r.lastAccess ? <LocalTime format="date" iso={r.lastAccess} /> : '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {nav('bottom')}
    </Gutter>
  )
}
