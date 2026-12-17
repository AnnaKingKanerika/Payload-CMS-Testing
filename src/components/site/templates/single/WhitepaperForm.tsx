'use client'

import React, { useId, useState } from 'react'

import { CONSENT_MESSAGE, CONSENT_TEXT } from '@/lib/forms/consent'

import { isEmail, isFreeMail, submitDownload } from './submitDownload'

type Props = {
  postId: number
  /** Content type of postId (default posts); the checklist page uses this form too. */
  collection?: 'posts' | 'checklists'
  title: string
  submitLabel: string
  consent: string
  formName: string
  businessEmailOnly: boolean
}

type Errors = Partial<Record<'name' | 'email' | 'phone' | 'organization' | 'consent', string>>

const Arrow = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/**
 * "Download Your Whitepaper Now" (Elementor template 53757, "Whitepaper Form"): full name, work
 * email, mobile number, company and consent. The entry is saved in Form Submissions; the server
 * answers with the post's Whitepaper PDF, which opens in a new tab.
 */
export function WhitepaperForm(props: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const uid = useId()
  const errId = (k: keyof Errors) => `${uid}-${k}-err`
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span className="pp-wf__error" id={errId(k)}>
        {errors[k]}
      </span>
    ) : null

  const onSubmit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    const v = (k: string) => String(f.get(k) ?? '').trim()
    const e: Errors = {}
    if (!v('name')) e.name = 'This field is required.'
    if (!isEmail(v('email'))) e.email = 'Please enter a valid email address.'
    else if (isFreeMail(v('email'))) e.email = 'Please use your work email.'
    if (!/^[+\d][\d\s()-]{5,}$/.test(v('phone'))) e.phone = 'Please enter a valid phone number.'
    if (!v('organization')) e.organization = 'This field is required.'
    // Consent: on every form, ticked on load and required (src/lib/forms/consent.ts).
    if (f.get('consent') !== 'on') e.consent = CONSENT_MESSAGE
    setErrors(e)
    // The first field with a problem takes focus; its message is tied to it (aria-describedby).
    const first = Object.keys(e)[0]
    if (first) return void (ev.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
    setBusy(true)
    setError('')
    try {
      await submitDownload({
        postId: props.postId,
        collection: props.collection ?? 'posts',
        name: v('name'),
        email: v('email'),
        phone: v('phone'),
        organization: v('organization'),
        consent: true,
        website: f.get('website'),
        form: props.formName,
        page: props.title,
      })
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  const field = (name: keyof Errors, placeholder: string, type = 'text', autoComplete?: string) => (
    <div className="pp-wf__field">
      <input
        aria-describedby={errors[name] ? errId(name) : undefined}
        aria-invalid={Boolean(errors[name])}
        aria-label={placeholder.replace('*', '')}
        autoComplete={autoComplete}
        name={name}
        placeholder={placeholder}
        required
        type={type}
      />
      {err(name)}
    </div>
  )

  return (
    <form className="pp-wf" noValidate onSubmit={onSubmit}>
      {field('name', 'Your Full Name*', 'text', 'name')}
      {field('email', 'Work Email*', 'email', 'email')}
      {field('phone', 'Mobile Number*', 'tel', 'tel')}
      {field('organization', 'Your Company*', 'text', 'organization')}
      <div className="pp-wf__field">
        <label className="pp-wf__consent">
          <input aria-describedby={errors.consent ? errId('consent') : undefined} aria-invalid={Boolean(errors.consent)} defaultChecked name="consent" required type="checkbox" />
          <span>{props.consent || CONSENT_TEXT}</span>
        </label>
        {err('consent')}
      </div>
      {/* People never see this field; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="pp-gate__hp" name="website" tabIndex={-1} />
      {error ? (
        <p className="pp-wf__error" role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="pp-wf__done" role="status">
          Your submission was successful.
        </p>
      ) : null}
      <button className="pp-btn pp-btn--full pp-wf__submit" disabled={busy} type="submit">
        {busy ? 'Please wait…' : props.submitLabel} <Arrow />
      </button>
    </form>
  )
}
