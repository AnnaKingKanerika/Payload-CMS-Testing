'use client'

import React, { useEffect, useRef, useState } from 'react'

import { Arrow } from '../ui'
import { CONSENT_TEXT } from '@/lib/forms/consent'
import { formHeaders } from '@/lib/forms/recaptchaClient'
import { voiceInput } from '@/elementor/voiceInput'

type Props = {
  choiceLabel: string
  choices: string[]
  buttonLabel: string
  formName: string
  /** Shown instead of the form after sending. */
  thanks: React.ReactNode
}

/**
 * Name, Organization Email, Organization Name, a choice, Message and the consent box; sends to /next/form
 * (kind "request"), which saves the entry in Form Submissions. Then the thank-you panel shows.
 */
export function RequestFormClient({ choiceLabel, choices, buttonLabel, formName, thanks }: Props) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  const message = useRef<HTMLTextAreaElement>(null)
  // The message box's microphone button, as on kanerika.com (src/elementor/voiceInput.ts).
  useEffect(() => (message.current ? voiceInput(message.current) : undefined), [])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setState('sending')
    try {
      const res = await fetch('/next/form', {
        method: 'POST',
        headers: await formHeaders('request'),
        body: JSON.stringify({ ...data, consent: data.consent === 'on', kind: 'request', form: formName, page: document.title, pageUrl: window.location.pathname }),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) throw new Error(json.error || 'Something went wrong. Please try again.')
      setState('sent')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setState('error')
    }
  }

  if (state === 'sent') return <div role="status">{thanks}</div>

  return (
    <form className="ks-rform__form" onSubmit={submit}>
      <div className="ks-rform__field">
        <label htmlFor="rf-name">Name</label>
        <input autoComplete="name" id="rf-name" maxLength={120} name="name" placeholder="Enter Your Full Name*" required />
      </div>
      <div className="ks-rform__field">
        <label htmlFor="rf-email">Organization Email</label>
        <input autoComplete="email" id="rf-email" maxLength={160} name="email" placeholder="Enter Your Organization Email*" required type="email" />
      </div>
      <div className="ks-rform__field">
        <label htmlFor="rf-org">Organization Name</label>
        <input autoComplete="organization" id="rf-org" maxLength={160} name="organization" placeholder="Enter Your Organization Name*" required />
      </div>
      <div className="ks-rform__field">
        <label htmlFor="rf-choice">{choiceLabel}</label>
        <div className="ks-rform__select">
          <select id="rf-choice" name="requirement" required>
            {choices.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <svg aria-hidden="true" height="6" viewBox="0 0 10 6" width="11">
            <path d="M0 0h10L5 6z" fill="currentColor" />
          </svg>
        </div>
      </div>
      <div className="ks-rform__field ks-rform__field--wide">
        <label htmlFor="rf-message">Message</label>
        <textarea id="rf-message" maxLength={5000} ref={message} name="message" placeholder="Describe Your Thoughts*" required rows={6} />
      </div>
      {/* Consent (src/lib/forms/consent.ts): ticked on load; unticked, the browser stops the send and
          FormErrors shows the message under it. */}
      <div className="kc-consent ks-rform__field--wide">
        <label>
          <input defaultChecked name="consent" required type="checkbox" />
          <span>{CONSENT_TEXT}</span>
        </label>
      </div>
      {/* Left empty by people; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="ks-rform__trap" name="website" tabIndex={-1} />
      {state === 'error' ? (
        <p className="ks-rform__error ks-rform__field--wide" role="alert">
          {error}
        </p>
      ) : null}
      <button className="ks-btn ks-btn--gradient ks-rform__submit" disabled={state === 'sending'} type="submit">
        <span>{state === 'sending' ? 'Sending…' : buttonLabel}</span>
        <Arrow />
      </button>
    </form>
  )
}
