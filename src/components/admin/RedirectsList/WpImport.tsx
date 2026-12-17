'use client'

import { toast } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import './WpImport.scss'

type Row = { line: number; from: string; to: string; status: 'add' | 'duplicate' | 'error'; reason?: string }
type Result = { dryRun: boolean; format: string; added: number; skipped: number; errors: number; rows: Row[] }

const FORMATS: Record<string, string> = {
  redirection: 'WordPress Redirection export',
  payload: 'this site’s own export',
  plain: 'two columns: Old URL, New URL',
}
const STATUS: Record<Row['status'], string> = { add: 'Add', duplicate: 'Skip (duplicate)', error: 'Error' }

/**
 * Tools → Redirects → "Import from WordPress": choose the CSV exported by WordPress's Redirection plugin,
 * see what will happen to each row (added, skipped as a duplicate, or an error and why), then import.
 * Checks and saving: /next/redirect-import (src/lib/redirects/importCsv.ts).
 */
export function WpImport() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [csv, setCsv] = useState('')
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [show, setShow] = useState<'all' | Row['status']>('all')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy])

  const reset = () => {
    setCsv('')
    setFileName('')
    setResult(null)
    setError(null)
    setShow('all')
  }

  const send = async (text: string, dryRun: boolean) => {
    setBusy(true)
    setError(null)
    try {
      const r = await fetch('/next/redirect-import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: text, dryRun }),
      })
      const data = (await r.json().catch(() => ({}))) as Result & { error?: string }
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`)
      setResult(data)
      setShow(dryRun ? 'all' : data.errors ? 'error' : 'all')
      if (!dryRun) {
        toast.success(`${data.added} redirect${data.added === 1 ? '' : 's'} imported.`)
        router.refresh()
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const onFile = async (file: File | undefined) => {
    reset()
    if (!file) return
    setFileName(file.name)
    const text = await file.text()
    setCsv(text)
    await send(text, true)
  }

  const rows = result ? (show === 'all' ? result.rows : result.rows.filter((r) => r.status === show)) : []

  return (
    <>
      <button
        className="kc-wplist__button kc-wplist__button--secondary"
        onClick={() => {
          reset()
          setOpen(true)
        }}
        type="button"
      >
        Import from WordPress
      </button>
      {open ? (
        <div className="kc-wpimport" role="presentation">
          <div aria-labelledby="kc-wpimport-title" aria-modal="true" className="kc-wpimport__box" role="dialog">
            <h2 id="kc-wpimport-title">Import redirects from WordPress</h2>
            <p>
              In WordPress, open <strong>Tools → Redirection → Import/Export</strong>, export <strong>Everything</strong> as <strong>CSV</strong>, then choose
              that file here. You see what will happen to every row before anything is saved. Old URLs that already have a redirect are skipped.
            </p>
            <label className="kc-wpimport__file">
              <input accept=".csv,text/csv" disabled={busy} onChange={(e) => void onFile(e.target.files?.[0])} type="file" />
            </label>
            {busy ? <p className="kc-wpimport__muted">{result ? 'Importing…' : 'Checking the file…'}</p> : null}
            {error ? (
              <p className="kc-wpimport__error" role="alert">
                {error}
              </p>
            ) : null}

            {result ? (
              <>
                <p className="kc-wpimport__summary">
                  {fileName ? <strong>{fileName}</strong> : null} ({FORMATS[result.format] ?? result.format}):{' '}
                  {result.dryRun ? (
                    <>
                      <strong>{result.added}</strong> to add, <strong>{result.skipped}</strong> skipped (duplicate), <strong>{result.errors}</strong> with errors.
                    </>
                  ) : (
                    <>
                      <strong>{result.added}</strong> added, <strong>{result.skipped}</strong> skipped (duplicate), <strong>{result.errors}</strong> with errors.
                    </>
                  )}
                </p>
                <div className="kc-wpimport__tabs" role="tablist">
                  {(['all', 'add', 'duplicate', 'error'] as const).map((s) => (
                    <button aria-selected={show === s} className={show === s ? 'is-current' : undefined} key={s} onClick={() => setShow(s)} role="tab" type="button">
                      {s === 'all' ? `All (${result.rows.length})` : `${s === 'add' ? (result.dryRun ? 'To add' : 'Added') : s === 'duplicate' ? 'Skipped' : 'Errors'} (${result.rows.filter((r) => r.status === s).length})`}
                    </button>
                  ))}
                </div>
                <div className="kc-wpimport__table-wrap">
                  <table className="kc-wpimport__table">
                    <thead>
                      <tr>
                        <th scope="col">Row</th>
                        <th scope="col">Old URL → New URL</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={3}>Nothing here.</td>
                        </tr>
                      ) : (
                        rows.slice(0, 500).map((r) => (
                          <tr className={`kc-wpimport__row--${r.status}`} key={r.line}>
                            <td>{r.line}</td>
                            <td>
                              <code>{r.from || '—'}</code>
                              {r.to ? (
                                <>
                                  {' → '}
                                  <code>{r.to}</code>
                                </>
                              ) : null}
                            </td>
                            <td>
                              <strong>{r.status === 'add' && !result.dryRun ? 'Added' : STATUS[r.status]}</strong>
                              {r.reason ? <span className="kc-wpimport__reason">{r.reason}</span> : null}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  {rows.length > 500 ? <p className="kc-wpimport__muted">First 500 of {rows.length} rows shown.</p> : null}
                </div>
              </>
            ) : null}

            <div className="kc-wpimport__actions">
              {result?.dryRun && result.added > 0 ? (
                <button className="kc-wpimport__primary" disabled={busy} onClick={() => void send(csv, false)} type="button">
                  Import {result.added} redirect{result.added === 1 ? '' : 's'}
                </button>
              ) : null}
              <button className="kc-wpimport__secondary" disabled={busy} onClick={() => setOpen(false)} type="button">
                {result && !result.dryRun ? 'Done' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
