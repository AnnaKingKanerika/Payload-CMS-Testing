'use client'

import { Gutter, Link, useConfig, usePreferences } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useMemo, useState } from 'react'

import { formatLocal, LocalTime } from '../LocalTime'

import { BulkEdit, type BulkEditValues } from './BulkEdit'
import { listPrefKey, MAX_PER_PAGE, toSearch, type ListData, type ListPrefs, type ListQuery, type Row } from './shared'

const cls = 'kc-wplist'

type BulkAction = '' | 'edit' | 'publish' | 'draft' | 'trash' | 'restore' | 'delete'
/** undo: ids just moved to the Trash, so the notice can offer "Undo" as WordPress does. */
type Notice = { kind: 'success' | 'error'; text: string; undo?: string[] } | null
/** Answers of Payload's REST API (bulk: docs / errors) and of /next/quick-edit (updated / failed). */
type ApiBody = {
  docs?: { id: number | string }[]
  errors?: { message: string }[]
  message?: string
  error?: string
  updated?: string[]
  failed?: { id: string; title: string; error: string }[]
  /** Bulk Edit: live items whose change went into their unpublished edits. */
  inDraft?: string[]
}
const failedList = (failed: NonNullable<ApiBody['failed']>) => failed.map((f) => `“${f.title}”: ${f.error}`).join(' · ')

/**
 * `menu`: the collection's list menu items from plugins (Import / Export), rendered by Payload and
 * shown next to "Add New", where Payload's own list puts them in its "…" menu.
 */
export function ListClient({ data, menu }: { data: ListData; menu?: React.ReactNode[] }) {
  const router = useRouter()
  const { config } = useConfig()
  const { setPreference } = usePreferences()
  const api = `${config.serverURL || ''}${config.routes.api}/${data.collection}`
  const { query, prefs } = data

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [screenOpen, setScreenOpen] = useState(false)

  // A new page of rows clears the selection.
  useEffect(() => setSelected(new Set()), [data.rows])

  const href = (change: Partial<ListQuery>) => `${data.baseHref}${toSearch(query, change)}`
  const go = (change: Partial<ListQuery>) => router.push(href({ paged: 1, ...change }))

  const visible = useMemo(
    () => data.columns.filter((c) => !prefs.hidden.includes(c.key)),
    [data.columns, prefs.hidden],
  )
  const noun = (n: number) => (n === 1 ? data.singular.toLowerCase() : data.plural.toLowerCase())

  // --- Actions (REST API, with the user's own permissions) ---
  const idsQuery = (ids: string[]) => {
    const p = new URLSearchParams()
    ids.forEach((id, i) => p.set(`where[id][in][${i}]`, id))
    return p.toString()
  }

  /**
   * Runs one request and shows what really happened. `done` gets the response body: Payload's bulk
   * PATCH / DELETE answer { docs, errors } (items the user may not change are left out of docs).
   */
  const run = async (
    label: string,
    request: () => Promise<Response>,
    done: string | ((body: ApiBody) => { text: string; kind?: 'success' | 'error'; undo?: string[] }),
    undo?: string[],
  ) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await request()
      const body = (await res.json().catch(() => ({}))) as ApiBody
      const changed = body.docs?.length ?? 0
      if ((!res.ok || body.errors?.length) && !changed) {
        throw new Error(
          body.errors?.map((e) => e.message).join(' ') ||
            (body.failed?.length ? `${body.error ?? `${label} failed.`} ${failedList(body.failed)}` : '') ||
            body.error ||
            body.message ||
            `${label} failed.`,
        )
      }
      const out = typeof done === 'string' ? { text: done, undo } : done(body)
      setNotice({ kind: out.kind ?? 'success', text: out.text, undo: out.undo })
      setSelected(new Set())
      router.refresh()
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : `${label} failed.` })
    } finally {
      setBusy(false)
    }
  }

  /** "3 posts moved to the Trash." or "2 of 3 posts moved to the Trash. Not changed: 1 (…)". */
  const countMessage = (asked: number, body: ApiBody, verb: string) => {
    const changed = body.docs?.length ?? 0
    const lead = changed === asked ? `${changed} ${noun(changed)} ${verb}.` : `${changed} of ${asked} ${noun(asked)} ${verb}.`
    const reasons = body.errors?.map((e) => e.message).filter(Boolean) ?? []
    const skipped = asked - changed
    return {
      text: skipped > 0 ? `${lead} Not changed: ${skipped}${reasons.length ? ` (${[...new Set(reasons)].join(' ')})` : ' (you may not change them)'}.` : lead,
      kind: changed === 0 ? ('error' as const) : ('success' as const),
      ids: (body.docs ?? []).map((d) => String(d.id)),
    }
  }

  const patch = (ids: string[], body: Record<string, unknown>, trash = false) =>
    fetch(`${api}?${trash ? 'trash=true&' : ''}${idsQuery(ids)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

  /** Trash: hidden from the site and the lists, restorable from the Trash view. */
  const moveToTrash = (ids: string[], what: string) =>
    run('Move to Trash', () => patch(ids, { deletedAt: new Date().toISOString() }), (body) => {
      if (ids.length === 1 && body.docs?.length === 1) return { text: `${what} moved to the Trash.`, undo: ids }
      const m = countMessage(ids.length, body, 'moved to the Trash')
      return { text: m.text, kind: m.kind, undo: m.ids }
    })

  /**
   * Restore from the Trash: as a draft, as WordPress does, so nothing goes live again by surprise.
   * Undo (right after "Move to Trash") puts the items back exactly as they were.
   */
  const restore = (ids: string[], what: string, asDraft = true) =>
    run('Restore', () => patch(ids, asDraft ? { deletedAt: null, _status: 'draft' } : { deletedAt: null }, true), (body) => {
      if (!asDraft) return { text: `${what} restored.` }
      if (ids.length === 1 && body.docs?.length === 1) return { text: `${what} restored as a draft.` }
      const m = countMessage(ids.length, body, 'restored as drafts')
      return { text: m.text, kind: m.kind }
    })

  /** Only from the Trash view: removes the documents and their versions for good. */
  const deleteForever = (ids: string[], what: string) => {
    if (!window.confirm(`Delete ${what} permanently? This cannot be undone.`)) return
    return run(
      'Delete',
      () => fetch(`${api}?trash=true&${idsQuery(ids)}`, { method: 'DELETE', credentials: 'include' }),
      (body) => (ids.length === 1 && body.docs?.length === 1 ? { text: `${what} permanently deleted.` } : countMessage(ids.length, body, 'permanently deleted')),
    )
  }

  const emptyTrash = () => {
    const n = data.counts.trash
    if (!window.confirm(`Permanently delete all ${n} ${noun(n)} in the Trash? This cannot be undone.`)) return
    return run(
      'Empty Trash',
      () => fetch(`${api}?trash=true&where[deletedAt][exists]=true`, { method: 'DELETE', credentials: 'include' }),
      (body) => countMessage(n, body, 'permanently deleted'),
    )
  }

  const bulk = (action: BulkAction, selectedIds: string[]) => {
    if (!action || !selectedIds.length) return
    // Only rows this user may change (authors: their own), as the row links show.
    const rowsById = new Map(data.rows.map((r) => [r.id, r]))
    const allowed = (r: Row | undefined) => (action === 'edit' || action === 'publish' || action === 'draft' ? r?.canUpdate : r?.canDelete)
    const ids = selectedIds.filter((id) => allowed(rowsById.get(id)))
    const skipped = selectedIds.length - ids.length
    if (!ids.length) {
      setNotice({ kind: 'error', text: `You may not change the selected ${noun(selectedIds.length)}.` })
      return
    }
    // Bulk Edit opens its panel above the rows; it lists the items it will change.
    if (action === 'edit') {
      setNotice(skipped ? { kind: 'error', text: `Skipped ${skipped} you may not change.` } : null)
      setEditing(null)
      setBulkIds(ids)
      return
    }
    const what = `${ids.length} ${noun(ids.length)}`
    const withSkipped = (p: Promise<void> | undefined) =>
      skipped ? p?.then(() => setNotice((n) => (n ? { ...n, text: `${n.text} Skipped ${skipped} you may not change.` } : n))) : p
    if (action === 'trash') return withSkipped(moveToTrash(ids, what))
    if (action === 'restore') return withSkipped(restore(ids, what))
    if (action === 'delete') return withSkipped(deleteForever(ids, what))
    // Through Quick Edit's endpoint, so a scheduled item loses its schedule too. It answers with the
    // items changed and, by title, those that failed.
    const status = action === 'publish' ? 'published' : 'draft'
    return withSkipped(
      run('Update', () => quickEdit({ collection: data.collection, ids, status }), (body) => {
        const verb = action === 'publish' ? 'published' : 'moved to draft'
        const updated = body.updated?.length ?? 0
        const failed = body.failed ?? []
        if (!failed.length) return { text: `${updated} ${noun(updated)} ${verb}.` }
        const list = failedList(failed)
        return { kind: 'error', text: `${updated} of ${ids.length} ${noun(ids.length)} ${verb}. Not changed: ${list}` }
      }),
    )
  }

  /** Quick Edit and bulk status changes (src/app/(frontend)/next/quick-edit). */
  const quickEdit = (body: Record<string, unknown>) =>
    fetch('/next/quick-edit', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const [editing, setEditing] = useState<string | null>(null)
  const [bulkIds, setBulkIds] = useState<string[] | null>(null)
  useEffect(() => {
    setEditing(null)
    setBulkIds(null)
  }, [data.rows])

  /** Bulk Edit: one request; the answer lists what changed and, by title, what was refused. */
  const saveBulkEdit = (ids: string[], values: BulkEditValues) =>
    run('Bulk Edit', () => quickEdit({ collection: data.collection, ids, edit: values }), (body) => {
      const updated = body.updated?.length ?? 0
      const failed = body.failed ?? []
      const inDraft = body.inDraft?.length ?? 0
      const lead = updated === ids.length ? `${updated} ${noun(updated)} updated.` : `${updated} of ${ids.length} ${noun(ids.length)} updated.`
      const draftNote = inDraft ? ` ${inDraft} live ${noun(inDraft)} had unpublished edits: the change was saved with those edits (live after Publish).` : ''
      if (!failed.length) return { text: `${lead}${draftNote}` }
      return { kind: 'error', text: `${lead}${draftNote} Not changed (${failed.length}): ${failedList(failed)}` }
    })

  const saveQuickEdit = async (row: Row, values: QuickValues) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await quickEdit({ collection: data.collection, id: row.id, ...values })
      const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string; scheduledAt?: string | null }
      if (!res.ok) throw new Error(body.error || 'Saving failed.')
      // A scheduled time is shown in the user's own time zone.
      const message = body.scheduledAt ? `Scheduled for ${formatLocal(body.scheduledAt, 'datetime')}.` : (body.message ?? '')
      setNotice({ kind: 'success', text: `“${values.title || row.title}” updated. ${message}` })
      setEditing(null)
      router.refresh()
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Saving failed.' })
    } finally {
      setBusy(false)
    }
  }

  const duplicate = (row: Row) =>
    run(
      'Duplicate',
      () => fetch(`${api}/${row.id}/duplicate`, { method: 'POST', credentials: 'include' }),
      `“${row.title}” duplicated as a draft.`,
    )

  // --- Selection ---
  const allIds = data.rows.map((r) => r.id)
  const allChecked = allIds.length > 0 && allIds.every((id) => selected.has(id))
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(allIds))
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  // --- Screen Options ---
  const savePrefs = async (next: ListPrefs) => {
    await setPreference(listPrefKey(data.collection), next)
    setScreenOpen(false)
    router.push(href({ paged: 1 }))
    router.refresh()
  }

  const statusLinks: { key: ListQuery['status']; label: string; count?: number }[] = [
    { key: 'all' as const, label: 'All', count: data.counts.all },
    ...(data.counts.mine !== undefined ? [{ key: 'mine' as const, label: 'Mine', count: data.counts.mine }] : []),
    { key: 'publish' as const, label: 'Published', count: data.counts.publish },
    { key: 'future' as const, label: 'Scheduled', count: data.counts.future },
    { key: 'draft' as const, label: 'Drafts', count: data.counts.draft },
    ...(data.counts.pending !== undefined ? [{ key: 'pending' as const, label: 'Pending', count: data.counts.pending }] : []),
    { key: 'trash' as const, label: 'Trash', count: data.counts.trash },
  ].filter((l) => l.key === 'all' || l.key === query.status || (l.count ?? 0) > 0)
  const showCornerstone = query.cornerstone || data.counts.cornerstone > 0

  const sortLink = (field: ListQuery['orderby'], label: string, title?: string) => {
    const active = query.orderby === field
    const order: ListQuery['order'] = active ? (query.order === 'asc' ? 'desc' : 'asc') : field === 'title' || field === 'hierarchy' ? 'asc' : 'desc'
    return (
      <Link className={`${cls}__sort${active ? ` ${cls}__sort--active` : ''}`} href={href({ orderby: field, order, paged: 1 })} prefetch={false} title={title}>
        <span>{label}</span>
        <span aria-hidden="true" className={`${cls}__sort-icon`}>
          {active ? (query.order === 'asc' ? '▲' : '▼') : '⇅'}
        </span>
      </Link>
    )
  }

  const colCount = 2 + visible.length

  // Column headings: shown above and below the table, as on WordPress list screens.
  const headRow = (
    <tr>
      <th className={`${cls}__check`} scope="col">
        <input aria-label="Select all" checked={allChecked} onChange={toggleAll} type="checkbox" />
      </th>
      <th className={`${cls}__col-title`} scope="col">
        {sortLink('title', 'Title')}
      </th>
      {visible.map((c) => (
        <th className={`${cls}__col-${c.key}`} key={c.key} scope="col">
          {c.key === 'date'
            ? sortLink('date', 'Date')
            : c.key === 'eventDate'
              ? sortLink('event', c.label)
              : c.key === 'parent'
                ? sortLink('hierarchy', c.label, 'Sort by hierarchy: parent pages, each followed by its child pages')
                : c.label}
        </th>
      ))}
    </tr>
  )

  return (
    <Gutter className={cls}>
      {/* Screen Options */}
      <div className={`${cls}__screen-meta`}>
        {screenOpen ? <ScreenOptions columns={data.columns} onApply={savePrefs} prefs={prefs} /> : null}
        <button
          aria-expanded={screenOpen}
          className={`${cls}__screen-tab`}
          onClick={() => setScreenOpen((v) => !v)}
          type="button"
        >
          Screen Options <span aria-hidden="true">{screenOpen ? '▲' : '▼'}</span>
        </button>
      </div>

      <div className={`${cls}__head`}>
        <h1>{data.plural}</h1>
        {data.newHref ? (
          <Link className={`${cls}__button`} href={data.newHref} prefetch={false}>
            Add {data.singular}
          </Link>
        ) : null}
        {menu?.length ? <div className={`${cls}__plugin-menu`}>{menu}</div> : null}
      </div>

      {notice ? (
        <div className={`${cls}__notice ${cls}__notice--${notice.kind}`} role="status">
          <p>
            {notice.text}
            {notice.undo?.length ? (
              <>
                {' '}
                <button className={`${cls}__link`} disabled={busy} onClick={() => restore(notice.undo!, `${notice.undo!.length} ${noun(notice.undo!.length)}`, false)} type="button">
                  Undo
                </button>
              </>
            ) : null}
          </p>
          <button aria-label="Dismiss" onClick={() => setNotice(null)} type="button">
            ×
          </button>
        </div>
      ) : null}

      <div className={`${cls}__subhead`}>
        <ul className={`${cls}__views`}>
          {statusLinks.map((l, i) => (
            <li key={l.key}>
              {query.status === l.key && !query.cornerstone ? (
                <strong>
                  {l.label} <span className={`${cls}__count`}>({l.count})</span>
                </strong>
              ) : (
                <Link href={href({ status: l.key, cornerstone: false, paged: 1 })} prefetch={false}>
                  {l.label} <span className={`${cls}__count`}>({l.count})</span>
                </Link>
              )}
              {i < statusLinks.length - 1 || showCornerstone ? <span className={`${cls}__sep`}> |</span> : null}
            </li>
          ))}
          {/* Yoast SEO's view on WordPress's All Posts screen. */}
          {showCornerstone ? (
            <li>
              {query.cornerstone ? (
                <strong>
                  Cornerstone content <span className={`${cls}__count`}>({data.counts.cornerstone})</span>
                </strong>
              ) : (
                <Link href={href({ status: 'all', cornerstone: true, paged: 1 })} prefetch={false}>
                  Cornerstone content <span className={`${cls}__count`}>({data.counts.cornerstone})</span>
                </Link>
              )}
            </li>
          ) : null}
        </ul>

        <form
          className={`${cls}__search`}
          onSubmit={(e) => {
            e.preventDefault()
            const s = String(new FormData(e.currentTarget).get('s') ?? '').trim()
            go({ s })
          }}
          role="search"
        >
          <label className={`${cls}__sr-only`} htmlFor={`${cls}-search`}>
            Search {data.plural}
          </label>
          <input defaultValue={query.s} id={`${cls}-search`} key={query.s} name="s" type="search" />
          <button className={`${cls}__button ${cls}__button--secondary`} type="submit">
            Search {data.plural}
          </button>
        </form>
      </div>

      {query.s || data.activeFilterLabels.length ? (
        <p className={`${cls}__filtered`}>
          {query.s ? (
            <>
              Search results for: <strong>{query.s}</strong>
            </>
          ) : null}
          {data.activeFilterLabels.map((l) => (
            <span className={`${cls}__chip`} key={l}>
              {l}
            </span>
          ))}
          <Link href={data.baseHref} prefetch={false}>
            Clear filters
          </Link>
        </p>
      ) : null}

      <TableNav
        busy={busy}
        data={data}
        onBulk={(a) => bulk(a, [...selected])}
        onFilter={(m, terms) => {
          const next = { ...query.terms }
          for (const [field, id] of Object.entries(terms)) {
            if (id) next[field] = id
            else delete next[field]
          }
          go({ m, terms: next })
        }}
        onEmptyTrash={query.status === 'trash' && data.canDelete && data.counts.trash > 0 ? emptyTrash : undefined}
        onPage={(p) => router.push(href({ paged: p }))}
        position="top"
        selectedCount={selected.size}
      />

      <div className={`${cls}__table-wrap`}>
        <table className={`${cls}__table${prefs.mode === 'extended' ? ` ${cls}__table--extended` : ''}`}>
          <thead>
            {headRow}
          </thead>
          <tbody>
            {bulkIds?.length ? (
              <tr className={`${cls}__quick-row`}>
                <td colSpan={colCount}>
                  <BulkEdit
                    busy={busy}
                    onCancel={() => setBulkIds(null)}
                    onRemove={(id) => setBulkIds((prev) => (prev ?? []).filter((x) => x !== id))}
                    onSave={(v) => void saveBulkEdit(bulkIds, v)}
                    options={data.quickEdit}
                    rows={bulkIds.map((id) => data.rows.find((r) => r.id === id)).filter((r): r is Row => Boolean(r))}
                  />
                </td>
              </tr>
            ) : null}
            {data.rows.length === 0 ? (
              <tr>
                <td className={`${cls}__empty`} colSpan={colCount}>
                  No {data.plural.toLowerCase()} found.
                </td>
              </tr>
            ) : (
              data.rows.map((row) =>
                editing === row.id ? (
                  <tr className={`${cls}__quick-row`} key={row.id}>
                    <td colSpan={colCount}>
                      <QuickEdit busy={busy} onCancel={() => setEditing(null)} onSave={(v) => saveQuickEdit(row, v)} options={data.quickEdit} row={row} />
                    </td>
                  </tr>
                ) : (
                <tr className={selected.has(row.id) ? `${cls}__row--selected` : undefined} key={row.id}>
                  <td className={`${cls}__check`}>
                    <input
                      aria-label={`Select ${row.title}`}
                      checked={selected.has(row.id)}
                      onChange={() => toggle(row.id)}
                      type="checkbox"
                    />
                  </td>
                  <td className={`${cls}__col-title`}>
                    <strong>
                      {row.depth ? <span className={`${cls}__state`}>{'— '.repeat(row.depth)}</span> : null}
                      {row.trashedAt ? (
                        <span className={`${cls}__title ${cls}__title--trashed`}>{row.title}</span>
                      ) : (
                        <Link className={`${cls}__title`} href={row.editHref} prefetch={false}>
                          {row.title}
                        </Link>
                      )}
                      {row.cornerstone ? (
                        <span aria-label="Cornerstone content" className={`${cls}__cornerstone`} title="Cornerstone content">
                          {' '}
                          ★
                        </span>
                      ) : null}
                      {row.status === 'draft' && !row.pending ? <span className={`${cls}__state`}> — Draft</span> : null}
                      {row.pending ? (
                        <span className={`${cls}__state`} title="Submitted for review by its author: open it to review, then Publish.">
                          {' — '}
                          <span className={`${cls}__pending`}>Pending Review</span>
                        </span>
                      ) : null}
                      {row.changed ? (
                        <span className={`${cls}__state`} title="Published, with saved edits that are not live yet: open it and click Publish changes.">
                          {' '}
                          — Unpublished changes
                        </span>
                      ) : null}
                      {row.status === 'scheduled' ? <span className={`${cls}__state`}> — Scheduled</span> : null}
                    </strong>
                    {prefs.mode === 'extended' && row.excerpt ? <p className={`${cls}__excerpt`}>{row.excerpt}</p> : null}
                    <div className={`${cls}__row-actions`}>
                      {row.trashedAt ? (
                        row.canDelete ? (
                          <>
                            <button className={`${cls}__link`} disabled={busy} onClick={() => restore([row.id], `“${row.title}”`)} type="button">
                              Restore
                            </button>
                            {' | '}
                            <button
                              className={`${cls}__link ${cls}__link--danger`}
                              disabled={busy}
                              onClick={() => deleteForever([row.id], `“${row.title}”`)}
                              type="button"
                            >
                              Delete Permanently
                            </button>
                          </>
                        ) : null
                      ) : (
                        <>
                          <Link href={row.editHref} prefetch={false}>
                            Edit
                          </Link>
                          {row.canUpdate ? (
                            <>
                              {' | '}
                              <button className={`${cls}__link`} disabled={busy} onClick={() => setEditing(row.id)} type="button">
                                Quick Edit
                              </button>
                            </>
                          ) : null}
                          {row.canDelete ? (
                            <>
                              {' | '}
                              <button
                                className={`${cls}__link ${cls}__link--danger`}
                                disabled={busy}
                                onClick={() => moveToTrash([row.id], `“${row.title}”`)}
                                type="button"
                              >
                                Trash
                              </button>
                            </>
                          ) : null}
                          {row.viewHref ? (
                            <>
                              {' | '}
                              <a href={row.viewHref} rel="noopener noreferrer" target="_blank">
                                {row.status === 'published' ? 'View' : 'Preview'}
                              </a>
                            </>
                          ) : null}
                          {data.canCreate ? (
                            <>
                              {' | '}
                              <button className={`${cls}__link`} disabled={busy} onClick={() => duplicate(row)} type="button">
                                Duplicate This
                              </button>
                            </>
                          ) : null}
                        </>
                      )}
                    </div>
                  </td>
                  {visible.map((c) => (
                    <td className={`${cls}__col-${c.key}`} key={c.key}>
                      <Cell column={c.key} hrefFor={(change) => href({ ...change, paged: 1 })} query={query} row={row} />
                    </td>
                  ))}
                </tr>
                ),
              )
            )}
          </tbody>
          <tfoot>
            {headRow}
          </tfoot>
        </table>
      </div>

      <TableNav
        busy={busy}
        data={data}
        onBulk={(a) => bulk(a, [...selected])}
        onEmptyTrash={query.status === 'trash' && data.canDelete && data.counts.trash > 0 ? emptyTrash : undefined}
        onPage={(p) => router.push(href({ paged: p }))}
        position="bottom"
        selectedCount={selected.size}
      />
    </Gutter>
  )
}

function Cell({
  column,
  hrefFor,
  query,
  row,
}: {
  column: string
  hrefFor: (change: Partial<ListQuery>) => string
  query: ListQuery
  row: Row
}) {
  if (column === 'author') {
    if (!row.author) return <span aria-hidden="true">—</span>
    return (
      <Link href={hrefFor({ author: row.author.id })} prefetch={false}>
        {row.author.name}
      </Link>
    )
  }
  if (column === 'parent') {
    if (!row.parent) return <span aria-hidden="true">—</span>
    return (
      <Link href={row.parent.editHref} prefetch={false}>
        {row.parent.name}
      </Link>
    )
  }
  if (column === 'eventDate') return row.eventDate ? <LocalTime format="date" iso={row.eventDate} /> : <span aria-hidden="true">—</span>
  if (column === 'date') {
    return (
      <>
        {row.date.label}
        <br />
        {row.date.iso ? <LocalTime format="list" iso={row.date.iso} /> : row.date.value}
      </>
    )
  }
  if (column === 'seoTitle') return row.seoTitle ? <>{row.seoTitle}</> : <span aria-hidden="true">—</span>
  if (column === 'metaDesc') return row.metaDesc ? <>{row.metaDesc}</> : <span aria-hidden="true">—</span>
  const terms = row.terms[column] ?? []
  if (!terms.length) return <span aria-hidden="true">—</span>
  return (
    <>
      {terms.map((t, i) => (
        <React.Fragment key={t.id}>
          {i > 0 ? ', ' : null}
          <Link href={hrefFor({ terms: { ...query.terms, [column]: t.id } })} prefetch={false}>
            {t.name}
          </Link>
        </React.Fragment>
      ))}
    </>
  )
}

function TableNav({
  busy,
  data,
  onBulk,
  onEmptyTrash,
  onFilter,
  onPage,
  position,
  selectedCount,
}: {
  busy: boolean
  data: ListData
  onBulk: (action: BulkAction) => void
  onEmptyTrash?: () => void
  onFilter?: (month: string, terms: Record<string, string>) => void
  onPage: (page: number) => void
  position: 'bottom' | 'top'
  selectedCount: number
}) {
  const [action, setAction] = useState<BulkAction>('')
  const [month, setMonth] = useState(data.query.m)
  const [terms, setTerms] = useState<Record<string, string>>(() =>
    Object.fromEntries(data.termFilters.map((f) => [f.field, data.query.terms[f.field] ?? ''])),
  )
  const [pageInput, setPageInput] = useState(String(data.query.paged))
  useEffect(() => setPageInput(String(data.query.paged)), [data.query.paged])

  const page = data.query.paged
  const last = data.totalPages

  return (
    <div className={`${cls}__nav ${cls}__nav--${position}`}>
      <div className={`${cls}__nav-left`}>
        <div className={`${cls}__group`}>
          <select aria-label="Bulk actions" onChange={(e) => setAction(e.target.value as BulkAction)} value={action}>
            <option value="">Bulk actions</option>
            {data.query.status === 'trash' ? (
              data.canDelete ? (
                <>
                  <option value="restore">Restore</option>
                  <option value="delete">Delete Permanently</option>
                </>
              ) : null
            ) : (
              <>
                {data.canUpdate ? <option value="edit">Edit</option> : null}
                {data.canUpdate ? <option value="publish">Publish</option> : null}
                {data.canUpdate ? <option value="draft">Move to Draft</option> : null}
                {data.canDelete ? <option value="trash">Move to Trash</option> : null}
              </>
            )}
          </select>
          <button
            className={`${cls}__button ${cls}__button--secondary`}
            disabled={busy || !action || selectedCount === 0}
            onClick={() => onBulk(action)}
            type="button"
          >
            Apply
          </button>
        </div>

        {onFilter ? (
          <div className={`${cls}__group`}>
            <select aria-label="Filter by date" onChange={(e) => setMonth(e.target.value)} value={month}>
              <option value="">All dates</option>
              {data.months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            {data.termFilters.map((f) => (
              <select
                aria-label={`Filter by ${f.label}`}
                key={f.field}
                onChange={(e) => setTerms((prev) => ({ ...prev, [f.field]: e.target.value }))}
                value={terms[f.field] ?? ''}
              >
                <option value="">All {f.label}</option>
                {f.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            ))}
            <button className={`${cls}__button ${cls}__button--secondary`} onClick={() => onFilter(month, terms)} type="button">
              Filter
            </button>
          </div>
        ) : null}

        {onEmptyTrash ? (
          <button className={`${cls}__button ${cls}__button--secondary`} disabled={busy} onClick={onEmptyTrash} type="button">
            Empty Trash
          </button>
        ) : null}
      </div>

      <div className={`${cls}__pages`}>
        <span className={`${cls}__total`}>
          {data.totalDocs.toLocaleString('en-US')} {data.totalDocs === 1 ? 'item' : 'items'}
        </span>
        {last > 1 ? (
          <>
            <button aria-label="First page" className={`${cls}__page-btn`} disabled={page <= 1} onClick={() => onPage(1)} type="button">
              «
            </button>
            <button aria-label="Previous page" className={`${cls}__page-btn`} disabled={page <= 1} onClick={() => onPage(page - 1)} type="button">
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
                    if (e.key !== 'Enter') return
                    const n = Math.min(last, Math.max(1, Number(pageInput) || 1))
                    onPage(n)
                  }}
                  value={pageInput}
                />
              ) : (
                <span>{page}</span>
              )}{' '}
              of {last.toLocaleString('en-US')}
            </span>
            <button aria-label="Next page" className={`${cls}__page-btn`} disabled={page >= last} onClick={() => onPage(page + 1)} type="button">
              ›
            </button>
            <button aria-label="Last page" className={`${cls}__page-btn`} disabled={page >= last} onClick={() => onPage(last)} type="button">
              »
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}

function ScreenOptions({
  columns,
  onApply,
  prefs,
}: {
  columns: ListData['columns']
  onApply: (prefs: ListPrefs) => void
  prefs: ListPrefs
}) {
  const [hidden, setHidden] = useState<string[]>(prefs.hidden)
  const [perPage, setPerPage] = useState(String(prefs.perPage))
  const [mode, setMode] = useState(prefs.mode)

  return (
    <form
      className={`${cls}__screen-options`}
      onSubmit={(e) => {
        e.preventDefault()
        const n = Math.min(MAX_PER_PAGE, Math.max(1, Math.floor(Number(perPage) || 20)))
        onApply({ hidden, perPage: n, mode })
      }}
    >
      <fieldset>
        <legend>Columns</legend>
        <div className={`${cls}__checks`}>
          {columns.map((c) => (
            <label key={c.key}>
              <input
                checked={!hidden.includes(c.key)}
                onChange={(e) =>
                  setHidden((prev) => (e.target.checked ? prev.filter((k) => k !== c.key) : [...prev, c.key]))
                }
                type="checkbox"
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Pagination</legend>
        <label>
          Number of items per page:{' '}
          <input
            className={`${cls}__per-page`}
            max={MAX_PER_PAGE}
            min={1}
            onChange={(e) => setPerPage(e.target.value)}
            type="number"
            value={perPage}
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>View mode</legend>
        <div className={`${cls}__checks`}>
          <label>
            <input checked={mode === 'compact'} name="mode" onChange={() => setMode('compact')} type="radio" />
            Compact view
          </label>
          <label>
            <input checked={mode === 'extended'} name="mode" onChange={() => setMode('extended')} type="radio" />
            Extended view
          </label>
        </div>
      </fieldset>
      <button className={`${cls}__button ${cls}__button--primary`} type="submit">
        Apply
      </button>
    </form>
  )
}

type QuickValues = {
  title: string
  slug: string
  status: Row['status']
  date: string
  /** Sent only when the field is offered (see ListData.quickEdit). */
  author?: string
  categories?: string[]
  tags?: string
  parent?: string
}

/** ISO date -> "YYYY-MM-DDTHH:mm" in the browser's time zone, for <input type="datetime-local">. */
const toLocalInput = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * WordPress's Quick Edit: title, slug, date and status in the row itself, plus Author (editors and
 * administrators), Parent (Pages), Categories and Tags where the collection has them. Status
 * "Scheduled" (or Published with a future date) keeps the item a draft and publishes it at that time.
 */
function QuickEdit({
  row,
  busy,
  onSave,
  onCancel,
  options,
}: {
  row: Row
  busy: boolean
  onSave: (v: QuickValues) => void
  onCancel: () => void
  options: ListData['quickEdit']
}) {
  const [title, setTitle] = useState(row.title === '(no title)' ? '' : row.title)
  const [slug, setSlug] = useState(row.slug)
  const [status, setStatus] = useState<Row['status']>(row.status)
  const [date, setDate] = useState(toLocalInput(row.scheduledAt ?? row.publishedAt))
  const [author, setAuthor] = useState(row.author?.id ?? '')
  const [parent, setParent] = useState(row.parent?.id ?? '')
  const [categories, setCategories] = useState<string[]>((row.terms.categories ?? []).map((t) => t.id))
  const [tags, setTags] = useState((row.terms.tags ?? []).map((t) => t.name).join(', '))
  const future = Boolean(date) && new Date(date).getTime() > Date.now()
  const problem =
    status === 'scheduled' && !date ? 'Pick the date and time to publish.' : status === 'scheduled' && !future ? 'Pick a date and time in the future.' : ''

  const showAuthor = Boolean(options.authors) && row.author !== undefined
  const showParent = Boolean(options.parents) && row.parent !== undefined
  const showCategories = Boolean(options.categories) && 'categories' in row.terms
  const showTags = options.hasTags && 'tags' in row.terms
  // A page cannot sit under itself.
  const parentChoices = (options.parents ?? []).filter((p) => p.id !== row.id)
  const authorChoices = options.authors ?? []
  const hasAuthorChoice = !author || authorChoices.some((a) => a.id === author)

  return (
    <form
      className={`${cls}__quick`}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      onSubmit={(e) => {
        e.preventDefault()
        if (problem) return
        onSave({
          title,
          slug,
          status,
          date: date ? new Date(date).toISOString() : '',
          ...(showAuthor ? { author } : {}),
          ...(showParent ? { parent } : {}),
          ...(showCategories ? { categories } : {}),
          ...(showTags ? { tags } : {}),
        })
      }}
    >
      <fieldset>
        <legend>Quick Edit</legend>
        <label>
          <span>Title</span>
          <input autoFocus onChange={(e) => setTitle(e.target.value)} value={title} />
        </label>
        <label>
          <span>Slug</span>
          <input onChange={(e) => setSlug(e.target.value)} value={slug} />
        </label>
        <label>
          <span>Date</span>
          <input onChange={(e) => setDate(e.target.value)} type="datetime-local" value={date} />
        </label>
        <label>
          <span>Status</span>
          <select onChange={(e) => setStatus(e.target.value as Row['status'])} value={status}>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
            <option value="draft">Draft</option>
          </select>
        </label>
      </fieldset>
      {showAuthor || showParent || showCategories || showTags ? (
        <fieldset className={`${cls}__quick-more`}>
          {showAuthor ? (
            <label>
              <span>Author</span>
              <select onChange={(e) => setAuthor(e.target.value)} value={author}>
                <option value="">— No author —</option>
                {!hasAuthorChoice && row.author ? <option value={row.author.id}>{row.author.name}</option> : null}
                {authorChoices.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {showParent ? (
            <label>
              <span>Parent</span>
              <select onChange={(e) => setParent(e.target.value)} value={parent}>
                <option value="">(no parent)</option>
                {parentChoices.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {showCategories ? (
            <div className={`${cls}__quick-field`} role="group" aria-label="Categories">
              <span>Categories</span>
              <div className={`${cls}__quick-cats`}>
                {(options.categories ?? []).map((c) => (
                  <label key={c.id}>
                    <input
                      checked={categories.includes(c.id)}
                      onChange={(e) => setCategories((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))}
                      type="checkbox"
                    />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          {showTags ? (
            <label>
              <span>Tags (separate with commas)</span>
              <input onChange={(e) => setTags(e.target.value)} value={tags} />
            </label>
          ) : null}
        </fieldset>
      ) : null}
      <p className={`${cls}__quick-note`}>
        {problem ||
          (status === 'published' && future
            ? 'The date is in the future, so this will be Scheduled and published automatically then.'
            : status === 'scheduled'
              ? 'Stays a draft until the date, then is published automatically.'
              : 'Times are in your computer’s time zone.')}
      </p>
      <div className={`${cls}__quick-actions`}>
        <button className={`${cls}__button`} disabled={busy || Boolean(problem)} type="submit">
          Update
        </button>
        <button className={`${cls}__button ${cls}__button--secondary`} disabled={busy} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  )
}
