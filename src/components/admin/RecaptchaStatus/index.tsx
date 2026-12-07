'use client'

import { toast, useDocumentInfo } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import '../EmailStatus/index.scss'

type Grecaptcha = { ready: (cb: () => void) => void; execute: (key: string, opts: { action: string }) => Promise<string> }
type W = { grecaptcha?: Grecaptcha; __kcCheckKey?: string }

/**
 * A real reCAPTCHA token for the saved site key, made in this browser (as on the website).
 * Google's script works with one site key per page: after changing the key, reload to test it.
 */
async function tokenForSavedKey(): Promise<string> {
  const { siteKey } = (await fetch('/next/recaptcha', { cache: 'no-store' }).then((r) => r.json())) as { siteKey?: string | null }
  if (!siteKey) throw new Error('No site key saved.')
  const w = window as unknown as W
  if (w.__kcCheckKey && w.__kcCheckKey !== siteKey) throw new Error('The site key changed: reload this page, then check again.')
  if (!w.__kcCheckKey) {
    w.__kcCheckKey = siteKey
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script')
      s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => reject(new Error('Google reCAPTCHA could not be loaded (blocked by the browser or network?).'))
      document.head.appendChild(s)
    })
  }
  const g = w.grecaptcha
  if (!g) throw new Error('Google reCAPTCHA could not be loaded.')
  await new Promise<void>((resolve) => g.ready(resolve))
  return g.execute(siteKey, { action: 'settings_check' }).catch(() => '')
}

type Status = { enabled: boolean; configured: boolean; source: 'cms' | 'env' | null; siteKey: string | null; minScore: number | null }

/** Settings → Integrations → Google reCAPTCHA v3: whether forms are checked, with which keys, and a "Check keys" button (a real test with Google). */
export function RecaptchaStatus() {
  const { lastUpdateTime } = useDocumentInfo()
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/next/recaptcha?status=1', { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [lastUpdateTime])

  const check = async () => {
    setBusy(true)
    try {
      const token = await tokenForSavedKey()
      const r = await fetch('/next/recaptcha', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const body = await r.json().catch(() => null)
      if (!r.ok || !body?.ok) throw new Error(body?.error || `HTTP ${r.status}`)
      toast.success(`Both keys work${typeof body.score === 'number' ? ` (Google scored this check ${body.score})` : ''}.`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  if (!status) return <div className="kc-email-status">Checking reCAPTCHA…</div>
  const title = !status.enabled ? 'reCAPTCHA is switched off: form submits are not checked' : status.configured ? 'reCAPTCHA is on' : 'reCAPTCHA not set up: form submits are not checked'
  return (
    <div className={`kc-email-status kc-email-status--${status.enabled && status.configured ? 'on' : 'off'}`}>
      <p className="kc-email-status__title">{title}</p>
      {status.configured ? (
        <dl>
          <dt>Keys from</dt>
          <dd>{status.source === 'cms' ? 'The fields below' : 'Vercel environment variables'}</dd>
          <dt>Site key</dt>
          <dd>{status.siteKey}</dd>
          <dt>Lowest score</dt>
          <dd>{status.minScore}</dd>
        </dl>
      ) : status.enabled ? (
        <p>Paste the Site key and Secret key from google.com/recaptcha/admin below and save.</p>
      ) : null}
      {status.configured ? (
        <button className="kc-email-status__button" disabled={busy} onClick={check} type="button">
          {busy ? 'Checking…' : 'Check keys'}
        </button>
      ) : null}
    </div>
  )
}
