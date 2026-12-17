'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './index.scss'

type Overlap = { valid: boolean; error?: string; matches: string[]; total: number }

/**
 * Top of a redirect's edit screen: the Old URL and the New URL it sends to, as typed (a custom URL)
 * or the public URL of the chosen page / post (saved value; it updates after Save). For a regex rule,
 * a warning when the pattern is invalid or also matches the Old URL of exact rules (those are checked
 * first, so the regex never applies to them).
 * (A new redirect opened with ?from=/old-page/&note=… starts with them filled in: fields.ts queryDefault.)
 */
export function RedirectSummary() {
  const { id } = useDocumentInfo()
  const from = useFormFields(([fields]) => fields.from?.value as string | undefined)
  const type = useFormFields(([fields]) => fields['to.type']?.value as string | undefined)
  const url = useFormFields(([fields]) => fields['to.url']?.value as string | undefined)
  const saved = useFormFields(([fields]) => fields.newUrl?.value as string | undefined)
  const isPattern = useFormFields(([fields]) => Boolean(fields.isPattern?.value))
  const to = type === 'custom' ? url : saved
  const [overlap, setOverlap] = useState<Overlap | null>(null)

  useEffect(() => {
    if (!isPattern || !from) return setOverlap(null)
    let alive = true
    const t = setTimeout(() => {
      fetch(`/next/redirect-overlap?pattern=${encodeURIComponent(from)}&id=${encodeURIComponent(String(id ?? ''))}`, { credentials: 'include', cache: 'no-store' })
        .then((r) => r.json())
        .then((d: Overlap) => alive && setOverlap(d))
        .catch(() => alive && setOverlap(null))
    }, 600)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [isPattern, from, id])

  return (
    <>
      <div className="kc-redirect-summary">
        <div>
          <p className="kc-redirect-summary__label">Old URL{isPattern ? ' (regex)' : ''}</p>
          <p className="kc-redirect-summary__url">{from || '—'}</p>
        </div>
        <span aria-hidden="true" className="kc-redirect-summary__arrow">
          →
        </span>
        <div>
          <p className="kc-redirect-summary__label">New URL</p>
          <p className="kc-redirect-summary__url">{to || (type === 'reference' ? 'Save to see the page’s URL' : '—')}</p>
        </div>
      </div>
      {overlap && !overlap.valid ? (
        <div className="kc-redirect-summary__warning" role="alert">
          <strong>This is not a valid regular expression:</strong> {overlap.error}
        </div>
      ) : null}
      {overlap?.valid && overlap.total > 0 ? (
        <div className="kc-redirect-summary__warning" role="alert">
          <strong>
            This pattern also matches the Old URL of {overlap.total} exact redirect{overlap.total > 1 ? 's' : ''}.
          </strong>{' '}
          Exact redirects are checked first, so this rule will not apply to {overlap.total > 1 ? 'those addresses' : 'that address'}:
          <ul>
            {overlap.matches.map((m) => (
              <li key={m}>
                <code>{m}</code>
              </li>
            ))}
            {overlap.total > overlap.matches.length ? <li>…and {overlap.total - overlap.matches.length} more</li> : null}
          </ul>
        </div>
      ) : null}
    </>
  )
}
