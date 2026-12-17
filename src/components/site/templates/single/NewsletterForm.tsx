'use client'

import React, { useState } from 'react'
import { CONSENT_TEXT } from '@/lib/forms/consent'
import { formHeaders } from '@/lib/forms/recaptchaClient'

/**
 * "Perspectives by Kanerika" newsletter box (Elementor template 5720, beside glossary and
 * newsroom posts). Sends the address to /next/form, which saves it in Payload Form → Submissions.
 */
export function NewsletterForm({
  heading,
  text,
  placeholder,
  buttonLabel,
  note,
  formName,
}: {
  heading?: string | null
  text?: string | null
  placeholder?: string | null
  buttonLabel?: string | null
  note?: string | null
  formName?: string | null
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    setState('sending')
    try {
      const res = await fetch('/next/form', {
        method: 'POST',
        headers: await formHeaders('newsletter'),
        body: JSON.stringify({ kind: 'newsletter', email: data.email, consent: data.consent === 'on', website: data.website, form: formName || 'Newsletter', page: document.title, pageUrl: window.location.pathname }),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) throw new Error(json.error || 'Something went wrong. Please try again.')
      form.reset()
      setState('sent')
    } catch (err) {
      setError((err as Error).message)
      setState('error')
    }
  }

  return (
    <div className="ap-news">
      {heading ? <h3 className="ap-news__heading">{heading}</h3> : null}
      {text ? <p className="ap-news__text">{text}</p> : null}
      {state === 'sent' ? (
        <p className="ap-news__done" role="status">
          Thank you for subscribing.
        </p>
      ) : (
        <form className="ap-news__form" onSubmit={submit}>
          <input aria-label="Email address" autoComplete="email" maxLength={160} name="email" placeholder={placeholder || 'Enter your email address'} required type="email" />
          {/* Left empty by people; bots fill it. */}
          <input aria-hidden="true" autoComplete="off" className="bl-form__trap" name="website" tabIndex={-1} />
          {/* Consent (src/lib/forms/consent.ts): ticked on load; unticked, the browser stops the send
              and FormErrors shows the message under it. */}
          <div className="kc-consent">
            <label>
              <input defaultChecked name="consent" required type="checkbox" />
              <span>{CONSENT_TEXT}</span>
            </label>
          </div>
          <button disabled={state === 'sending'} type="submit">
            {state === 'sending' ? 'Sending…' : buttonLabel || 'Subscribe'}
          </button>
          {state === 'error' ? (
            <p className="ap-news__error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      )}
      {note ? <p className="ap-news__note">{note}</p> : null}
    </div>
  )
}
