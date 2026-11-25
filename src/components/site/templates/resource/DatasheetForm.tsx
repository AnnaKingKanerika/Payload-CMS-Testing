'use client'

import React, { useState } from 'react'

import { isEmail, isFreeMail, submitDownload } from '../single/submitDownload'

type Errors = Partial<Record<'name' | 'email' | 'consent', string>>

const Arrow = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/**
 * "Datasheet Download Form" (Elementor, template 91276): full name, business email and consent
 * (ticked by default, as on kanerika.com). The entry is saved in Form Submissions; the server answers
 * with the datasheet's PDF, which opens in a new tab.
 */
export function DatasheetForm({ docId, title, consent }: { docId: number; title: string; consent: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const onSubmit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    const v = (k: string) => String(f.get(k) ?? '').trim()
    const e: Errors = {}
    if (!v('name')) e.name = 'This field is required.'
    if (!isEmail(v('email'))) e.email = 'Please enter a valid email address.'
    else if (isFreeMail(v('email'))) e.email = 'Please use your work email.'
    if (f.get('consent') !== 'on') e.consent = 'This field is required.'
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    setError('')
    try {
      await submitDownload({
        collection: 'data-sheets',
        postId: docId,
        name: v('name'),
        email: v('email'),
        consent: true,
        website: f.get('website'),
        form: 'Datasheet Download Form',
        page: title,
      })
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    }
    setBusy(false)
  }

  return (
    <form className="rs-dsf" noValidate onSubmit={onSubmit}>
      <div className="rs-dsf__field">
        <label htmlFor="rs-dsf-name">Full Name</label>
        <input aria-invalid={Boolean(errors.name)} autoComplete="name" id="rs-dsf-name" name="name" placeholder="Enter Full Name" required type="text" />
        {errors.name ? <span className="rs-dsf__error">{errors.name}</span> : null}
      </div>
      <div className="rs-dsf__field">
        <label htmlFor="rs-dsf-email">Enter Business Email</label>
        <input aria-invalid={Boolean(errors.email)} autoComplete="email" id="rs-dsf-email" name="email" placeholder="email@company.com" required type="email" />
        {errors.email ? <span className="rs-dsf__error">{errors.email}</span> : null}
      </div>
      <div className="rs-dsf__field rs-dsf__field--consent">
        <label className="rs-dsf__consent">
          <input aria-invalid={Boolean(errors.consent)} defaultChecked name="consent" required type="checkbox" />
          {consent}
        </label>
        {errors.consent ? <span className="rs-dsf__error">{errors.consent}</span> : null}
      </div>
      {/* People never see this field; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="pp-gate__hp" name="website" tabIndex={-1} />
      {error ? (
        <p className="rs-dsf__error" role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="rs-dsf__done" role="status">
          Your submission was successful.
        </p>
      ) : null}
      <button className="rs-dsf__submit" disabled={busy} type="submit">
        {busy ? 'Please wait…' : 'Download Now'} <Arrow />
      </button>
    </form>
  )
}
