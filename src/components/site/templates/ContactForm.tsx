'use client'

import React, { useState } from 'react'

/**
 * "Let’s Transform Your Business" form (Elementor template 662 "Get Started form"): name,
 * organization, phone, email, queries and the marketing consent. Sends to /next/form, which saves
 * the entry in Form Submissions.
 */
export function ContactForm({ consent, buttonLabel, formName }: { consent?: string | null; buttonLabel: string; formName: string }) {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          consent: data.consent === 'on',
          form: formName,
          page: document.title,
          pageUrl: window.location.pathname,
        }),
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

  if (state === 'sent') {
    return (
      <p className="bl-form__done" role="status">
        Your submission was successful.
      </p>
    )
  }

  return (
    <form className="bl-form" onSubmit={submit}>
      <input aria-label="Full name" autoComplete="name" maxLength={120} name="name" placeholder="Enter Your Full Name*" required />
      <input aria-label="Organization name" autoComplete="organization" maxLength={160} name="organization" placeholder="Enter Your Organization Name*" required />
      <input aria-label="Callback phone number" autoComplete="tel" maxLength={40} name="phone" placeholder="Best Callback Phone Number (With Country Code)" required type="tel" />
      <input aria-label="Organization email" autoComplete="email" maxLength={160} name="email" placeholder="Enter Your Organization Email*" required type="email" />
      <textarea aria-label="Your queries" className="bl-form__wide" maxLength={5000} name="message" placeholder="Your Queries*" required rows={4} />
      {/* Left empty by people; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="bl-form__trap" name="website" tabIndex={-1} />
      {consent ? (
        <label className="bl-form__wide bl-form__consent">
          <input name="consent" type="checkbox" /> {consent}
        </label>
      ) : null}
      {state === 'error' ? (
        <p className="bl-form__wide bl-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="bl-form__wide bl-form__submit" disabled={state === 'sending'} type="submit">
        {state === 'sending' ? 'Sending…' : buttonLabel}
        <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
          <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
    </form>
  )
}
