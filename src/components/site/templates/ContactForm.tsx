'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { voiceInput } from '@/elementor/voiceInput'
import { readTracking } from '../tracking'
import { CONSENT_TEXT } from '@/lib/forms/consent'
import { formHeaders } from '@/lib/forms/recaptchaClient'

/**
 * "Let’s Transform Your Business" form (Elementor template 662 "Get Started Form"): Full Name,
 * Business Email, Callback Phone (optional), How Can We Help You, the marketing consent (ticked by
 * default and required: src/lib/forms/consent.ts) and the visit's UTM / GCLID values. Sends to /next/form, which saves the entry in Form
 * Submissions.
 */
export function ContactForm({ consent, buttonLabel, formName }: { consent?: string | null; buttonLabel: string; formName: string }) {
  const id = useId()
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  const message = useRef<HTMLTextAreaElement>(null)
  // The microphone button kanerika.com puts in the message box (speech to text).
  useEffect(() => (message.current ? voiceInput(message.current) : undefined), [])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    setState('sending')
    try {
      const res = await fetch('/next/form', {
        method: 'POST',
        headers: await formHeaders('contact'),
        body: JSON.stringify({
          ...data,
          consent: data.consent === 'on',
          form: formName,
          page: document.title,
          pageUrl: window.location.pathname,
          tracking: readTracking(),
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
    <form className="gs-form" onSubmit={submit}>
      <div className="gs-form__group">
        <label className="gs-form__label gs-form__label--req" htmlFor={`${id}-name`}>
          Full Name
        </label>
        <input autoComplete="name" id={`${id}-name`} maxLength={120} name="name" placeholder="Name" required />
      </div>
      <div className="gs-form__group">
        <label className="gs-form__label gs-form__label--req" htmlFor={`${id}-email`}>
          Business Email
        </label>
        <input autoComplete="email" id={`${id}-email`} maxLength={160} name="email" placeholder="name@company.com" required type="email" />
      </div>
      <div className="gs-form__group">
        <label className="gs-form__label" htmlFor={`${id}-phone`}>
          Callback Phone Number (with country code)
        </label>
        <input autoComplete="tel" id={`${id}-phone`} maxLength={40} name="phone" placeholder="+8556526374" type="tel" />
      </div>
      <div className="gs-form__group gs-form__group--message">
        <label className="gs-form__label gs-form__label--req" htmlFor={`${id}-message`}>
          How Can We Help You
        </label>
        <textarea id={`${id}-message`} maxLength={5000} name="message" placeholder="Queries" ref={message} required rows={2} />
      </div>
      {/* Left empty by people; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="bl-form__trap" name="website" tabIndex={-1} />
      {/* Unticked: the browser stops the send and FormErrors shows the message under it. */}
      <div className="kc-consent">
        <label className="gs-form__consent">
          <input defaultChecked name="consent" required type="checkbox" />
          <span>{consent || CONSENT_TEXT}</span>
        </label>
      </div>
      {state === 'error' ? (
        <p className="gs-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="gs-form__submit" disabled={state === 'sending'} type="submit">
        {state === 'sending' ? 'Sending…' : buttonLabel}
        <svg aria-hidden="true" height="14" viewBox="0 0 16 16" width="14">
          <path d="M1 8h13M9 3l5 5-5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
    </form>
  )
}
