'use client'

import { toast, useAuth, useDocumentInfo } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './index.scss'

type Status = {
  configured: boolean
  source: 'cms' | 'env' | null
  host: string | null
  port: number
  security: 'starttls' | 'ssl' | 'none' | null
  user: string | null
  passwordSet: boolean
  from: string | null
}

const SECURITY: Record<string, string> = { starttls: 'STARTTLS', ssl: 'SSL / TLS', none: 'None' }

/**
 * Settings → Email SMTP: which mail server is in use (Mail server fields below, or Vercel's environment
 * variables), a "Check connection" button (logs in, sends nothing) and a "Send test email" button
 * that sends a message to the logged-in user (src/app/(frontend)/next/email-test).
 */
export function EmailStatus() {
  const { user } = useAuth()
  const { lastUpdateTime } = useDocumentInfo()
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState<'verify' | 'send' | null>(null)

  // Reloaded after every save, so a changed server shows straight away.
  useEffect(() => {
    fetch('/next/email-test', { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [lastUpdateTime])

  const run = async (action: 'verify' | 'send') => {
    setBusy(action)
    try {
      const r = await fetch('/next/email-test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'verify' ? { action: 'verify' } : {}),
      })
      const body = await r.json().catch(() => null)
      if (!r.ok || !body?.ok) throw new Error(body?.error || `HTTP ${r.status}`)
      if (action === 'verify') toast.success('Connected: the mail server accepted the login.')
      else toast.success(`Test email sent to ${body.to}. Check the inbox (and the spam folder).`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      toast.error(action === 'verify' ? `Could not connect: ${msg}` : `The test email was not sent: ${msg}`)
    } finally {
      setBusy(null)
    }
  }

  if (!status) return <div className="kc-email-status">Checking the mail server…</div>
  return (
    <div className={`kc-email-status kc-email-status--${status.configured ? 'on' : 'off'}`}>
      <p className="kc-email-status__title">{status.configured ? 'Mail server set up' : 'Mail server not set up: emails are not sent'}</p>
      {status.configured ? (
        <dl>
          <dt>Settings from</dt>
          <dd>{status.source === 'cms' ? 'Mail server (SMTP), below' : 'Vercel environment variables'}</dd>
          <dt>Server</dt>
          <dd>
            {status.host}:{status.port} {status.security ? `(${SECURITY[status.security]})` : ''}
          </dd>
          <dt>Login</dt>
          <dd>
            {status.user ?? '—'}
            {status.user ? (status.passwordSet ? ', password saved' : ', no password') : ''}
          </dd>
          <dt>From</dt>
          <dd>{status.from}</dd>
        </dl>
      ) : (
        <p>Fill in Mail server (SMTP) below and save. Then check the connection and send a test email.</p>
      )}
      {status.configured ? (
        <div className="kc-email-status__actions">
          <button className="kc-email-status__button" disabled={busy !== null} onClick={() => run('verify')} type="button">
            {busy === 'verify' ? 'Checking…' : 'Check connection'}
          </button>
          <button className="kc-email-status__button" disabled={busy !== null} onClick={() => run('send')} type="button">
            {busy === 'send' ? 'Sending…' : `Send test email to ${user?.email ?? 'me'}`}
          </button>
        </div>
      ) : null}
    </div>
  )
}
