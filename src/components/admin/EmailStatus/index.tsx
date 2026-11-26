'use client'

import { toast, useAuth } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import './index.scss'

type Status = { configured: boolean; host: string | null; port: number; user: string | null; from: string | null }

/**
 * Settings → Email: whether the mail server (SMTP, set in environment variables) is connected, and a
 * "Send test email" button that sends a message to the logged-in user (src/app/(frontend)/next/email-test).
 */
export function EmailStatus() {
  const { user } = useAuth()
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/next/email-test', { credentials: 'include', cache: 'no-store' })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [])

  const sendTest = async () => {
    setBusy(true)
    try {
      const r = await fetch('/next/email-test', { method: 'POST', credentials: 'include' })
      const body = await r.json().catch(() => null)
      if (!r.ok || !body?.ok) throw new Error(body?.error || `HTTP ${r.status}`)
      toast.success(`Test email sent to ${body.to}. Check the inbox (and the spam folder).`)
    } catch (e) {
      toast.error(`The test email was not sent: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  if (!status) return <div className="kc-email-status">Checking the mail server…</div>
  return (
    <div className={`kc-email-status kc-email-status--${status.configured ? 'on' : 'off'}`}>
      <p className="kc-email-status__title">{status.configured ? 'Mail server connected' : 'Mail server not set up: emails are not sent'}</p>
      {status.configured ? (
        <dl>
          <dt>Server</dt>
          <dd>
            {status.host}:{status.port}
          </dd>
          <dt>Login</dt>
          <dd>{status.user ?? '—'}</dd>
          <dt>From</dt>
          <dd>{status.from}</dd>
        </dl>
      ) : (
        <p>
          The site administrator sets the mail server in the environment variables SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and EMAIL_FROM_ADDRESS
          (on Vercel: Project → Settings → Environment Variables), then redeploys.
        </p>
      )}
      {status.configured ? (
        <button className="kc-email-status__button" disabled={busy} onClick={sendTest} type="button">
          {busy ? 'Sending…' : `Send test email to ${user?.email ?? 'me'}`}
        </button>
      ) : null}
    </div>
  )
}
