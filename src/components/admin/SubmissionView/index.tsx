'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { LocalTime } from '../LocalTime'

import '../SubmissionStatusCell/index.scss'
import './index.scss'

type Answer = { field: string; value: string }
type LogEntry = { action: string; status: 'success' | 'failed' | 'skipped'; at: string; message?: string }
type Status = 'new' | 'read' | 'spam'
const STATUS_LABELS: Record<Status, string> = { new: 'New', read: 'Read', spam: 'Spam' }
type Entry = {
  id: number
  createdAt: string
  status?: Status | null
  form?: { title?: string; fields?: { name?: string; label?: string }[] } | number | null
  submissionData?: Answer[]
  page?: string | null
  pageUrl?: string | null
  formName?: string | null
  tracking?: Record<string, string | null> | null
  actionsLog?: LogEntry[] | null
}

/** Labels of the answers the site's forms and the WordPress import use (form labels win). */
const LABELS: Record<string, string> = {
  name: 'Full Name',
  email: 'Email',
  phone: 'Phone',
  organization: 'Organization',
  designation: 'Job Title',
  requirement: 'Requirement',
  message: 'Message',
  date: 'Date',
  time: 'Time',
  service: 'Service',
  address: 'Address',
  consent: 'Agreed to marketing messages',
  page_title: 'Item',
}
const TRACKING: [string, string][] = [
  ['utm_source', 'UTM Source'],
  ['utm_medium', 'UTM Medium'],
  ['utm_campaign', 'UTM Campaign'],
  ['utm_term', 'UTM Term'],
  ['utm_content', 'UTM Content'],
  ['gclid', 'GCLID'],
]

const humanize = (key: string) => (/^field_[0-9a-f]+$/i.test(key) ? 'Other' : key.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase()))

function Value({ field, value }: Answer) {
  const v = value.trim()
  if (v === 'Yes' && field === 'consent') return <input aria-label="Ticked" checked disabled readOnly type="checkbox" />
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return <a href={`mailto:${v}`}>{v}</a>
  if (field === 'phone' && /^[+\d][\d\s()-]{5,}$/.test(v)) return <a href={`tel:${v.replace(/[^\d+]/g, '')}`}>{v}</a>
  if (/^https?:\/\/\S+$/.test(v)) return <a href={v} rel="noreferrer" target="_blank">{v}</a>
  return <span className="kc-sub__text">{v}</span>
}

/**
 * A submission as Elementor shows it: one table of answers (label | value), then the page and
 * campaign tracking, then the Actions Log (notification emails, import). The answers are read-only;
 * above them, the Status (New / Read / Spam, as in WordPress Flamingo) with Mark as spam / Not spam
 * / Mark as unread. Opening a new entry marks it read.
 * Shown instead of the stored fields on Payload Form → Submissions → (a submission).
 */
export function SubmissionView() {
  const { id, hasSavePermission } = useDocumentInfo()
  // The sidebar's Status field, kept in step with the buttons below.
  const dispatchFields = useFormFields(([, dispatch]) => dispatch)
  const [entry, setEntry] = useState<Entry | null>(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [statusError, setStatusError] = useState(false)
  const markedRead = useRef(false)

  useEffect(() => {
    if (!id) return
    fetch(`/api/form-entries/${id}?depth=1`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Entry) => setEntry(d))
      .catch(() => setError(true))
  }, [id])

  /** Saves a new status (only Status can change on an entry) and shows it here and in the sidebar. */
  const setStatus = useCallback(
    async (next: Status, quiet = false) => {
      if (!id) return
      setBusy(true)
      setStatusError(false)
      try {
        const r = await fetch(`/api/form-entries/${id}?depth=0`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: next }),
        })
        if (!r.ok) throw new Error(String(r.status))
        setEntry((e) => (e ? { ...e, status: next } : e))
        dispatchFields({ type: 'UPDATE', path: 'status', value: next, initialValue: next })
      } catch {
        if (!quiet) setStatusError(true)
      } finally {
        setBusy(false)
      }
    },
    [dispatchFields, id],
  )

  // Opening a new entry marks it read (as WordPress Flamingo does). Spam stays spam.
  useEffect(() => {
    if (!entry || markedRead.current || !hasSavePermission) return
    if ((entry.status ?? 'new') !== 'new') return
    markedRead.current = true
    void setStatus('read', true)
  }, [entry, hasSavePermission, setStatus])

  if (!id) return null
  if (error) return <p className="kc-sub__empty">This submission could not be loaded.</p>
  if (!entry) return <p className="kc-sub__empty">Loading…</p>

  const form = typeof entry.form === 'object' ? entry.form : null
  const formLabels = new Map((form?.fields ?? []).filter((f) => f.name).map((f) => [f.name!, f.label || '']))
  const label = (key: string) => formLabels.get(key) || LABELS[key] || humanize(key)
  const answers = (entry.submissionData ?? []).filter((a) => a.value?.trim())
  const extra: [string, React.ReactNode][] = [
    ...(entry.page ? [['Page Title', entry.page] as [string, React.ReactNode]] : []),
    ...(entry.pageUrl ? [['Page URL', <Value field="url" key="url" value={entry.pageUrl} />] as [string, React.ReactNode]] : []),
    ...TRACKING.filter(([k]) => entry.tracking?.[k]).map(([k, l]) => [l, entry.tracking![k]] as [string, React.ReactNode]),
  ]
  const log = entry.actionsLog ?? []
  const status: Status = entry.status ?? 'new'

  return (
    <div className="kc-sub">
      <div className="kc-sub__statusbar">
        <span className={`kc-entry-status kc-entry-status--${status}`}>{STATUS_LABELS[status]}</span>
        {hasSavePermission ? (
          <>
            {status === 'spam' ? (
              <button className="kc-sub__btn" disabled={busy} onClick={() => void setStatus('read')} type="button">
                Not spam
              </button>
            ) : (
              <button className="kc-sub__btn kc-sub__btn--spam" disabled={busy} onClick={() => void setStatus('spam')} type="button">
                Mark as spam
              </button>
            )}
            {status === 'read' ? (
              <button className="kc-sub__btn" disabled={busy} onClick={() => void setStatus('new')} type="button">
                Mark as unread
              </button>
            ) : null}
          </>
        ) : null}
        {statusError ? <span className="kc-sub__statuserror">The status could not be saved. Please try again.</span> : null}
      </div>

      <section className="kc-sub__box">
        <header className="kc-sub__head">
          <strong>Submission #{entry.id}</strong>
          <span>
            {form?.title ?? entry.formName ?? 'Website form'} · <LocalTime format="datetime" iso={entry.createdAt} />
          </span>
        </header>
        <table className="kc-sub__table">
          <tbody>
            {answers.map((a, i) => (
              <tr key={`${a.field}-${i}`}>
                <th scope="row">{label(a.field)}</th>
                <td>
                  <Value {...a} />
                </td>
              </tr>
            ))}
            {extra.map(([k, v]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="kc-sub__box">
        <header className="kc-sub__head">
          <strong>Actions Log</strong>
        </header>
        {log.length ? (
          log.map((l, i) => (
            <div className="kc-sub__log" key={i}>
              <div className="kc-sub__logline">
                <strong>{l.action}</strong>
                <span className={`kc-sub__status kc-sub__status--${l.status}`} aria-label={l.status}>
                  {l.status === 'success' ? '✓' : l.status === 'failed' ? '✕' : '–'}
                </span>
                <LocalTime format="datetime" iso={l.at} />
              </div>
              {l.message ? <p className={`kc-sub__msg kc-sub__msg--${l.status}`}>{l.message}</p> : null}
            </div>
          ))
        ) : (
          <p className="kc-sub__empty">No actions recorded for this submission.</p>
        )}
      </section>
    </div>
  )
}
