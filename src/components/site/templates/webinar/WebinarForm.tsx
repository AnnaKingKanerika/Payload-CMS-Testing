'use client'

import React, { useState } from 'react'

type Props = {
  webinarId: number
  /** register: upcoming webinar (date, time, designation, message). watch: on-demand video. */
  kind: 'register' | 'watch'
  consent: string
  /** Register: the options of "Select Date" / "Select Time". */
  dates?: string[]
  times?: string[]
  /** Watch: the webinar has a video address (it opens in a new tab after the form). */
  hasVideo?: boolean
}

type Field = 'name' | 'email' | 'phone' | 'organization' | 'designation' | 'date' | 'time' | 'consent'
type Errors = Partial<Record<Field, string>>

const REQUIRED = 'This field is required.'

const Arrow = () => (
  <svg aria-hidden="true" height="14" viewBox="0 0 16 14" width="16">
    <path d="M1 7h13M8.5 1.5 14 7l-5.5 5.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
  </svg>
)

/**
 * The form beside a webinar: "Register" for upcoming webinars, "Watch Now" for on-demand ones
 * (kanerika.com template 56023). Entries go to Form Submissions (/next/webinar-form); "Watch Now"
 * then opens the recording in a new tab.
 */
export function WebinarForm(props: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const watch = props.kind === 'watch'

  const onSubmit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const form = ev.currentTarget
    const f = new FormData(form)
    const v = (k: string) => String(f.get(k) ?? '').trim()
    const e: Errors = {}
    if (!v('name')) e.name = REQUIRED
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) e.email = 'Please enter a valid email address.'
    if (watch) {
      if (!/^[+\d][\d\s()-]{5,}$/.test(v('phone'))) e.phone = 'Please enter a valid phone number.'
      if (!v('organization')) e.organization = REQUIRED
    } else {
      if (props.dates?.length && !v('date')) e.date = REQUIRED
      if (props.times?.length && !v('time')) e.time = REQUIRED
      if (!v('designation')) e.designation = REQUIRED
    }
    if (f.get('consent') !== 'on') e.consent = REQUIRED
    setErrors(e)
    if (Object.keys(e).length) return

    // The new tab opens now, while the click still counts as the visitor's own action.
    const tab = watch && props.hasVideo ? window.open('', '_blank') : null
    if (tab) tab.opener = null
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/next/webinar-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: props.kind,
          webinarId: props.webinarId,
          name: v('name'),
          email: v('email'),
          phone: v('phone'),
          organization: v('organization'),
          designation: v('designation'),
          date: v('date'),
          time: v('time'),
          message: v('message'),
          consent: true,
          website: v('website'),
          pageUrl: window.location.href,
        }),
      })
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; url?: string }
      if (!res.ok || !body.ok) throw new Error(body.error || 'Something went wrong. Please try again.')
      if (body.url && tab) tab.location.href = body.url
      else if (body.url) window.open(body.url, '_blank', 'noopener')
      else tab?.close()
      setDone(true)
      form.reset()
    } catch (err) {
      tab?.close()
      setError((err as Error).message || 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  const msg = (name: Field) => (errors[name] ? <span className="wb-form__error">{errors[name]}</span> : null)
  const input = (name: Field, placeholder: string, type = 'text', autoComplete?: string) => (
    <div className="wb-form__group">
      <input
        aria-invalid={Boolean(errors[name])}
        aria-label={placeholder.replace('*', '')}
        autoComplete={autoComplete}
        name={name}
        placeholder={placeholder}
        type={type}
      />
      {msg(name)}
    </div>
  )
  const select = (name: 'date' | 'time', label: string, options: string[] = []) => (
    <div className="wb-form__group wb-form__group--half">
      <span className="wb-form__select">
        <select aria-invalid={Boolean(errors[name])} aria-label={label} defaultValue="" name={name}>
          <option value="">{label}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </span>
      {msg(name)}
    </div>
  )

  return (
    // method="post": a form sent before the page's script is ready never puts the details in the address.
    <form action="/next/webinar-form" className="wb-form" method="post" noValidate onSubmit={onSubmit}>
      {input('name', 'Your Full Name*', 'text', 'name')}
      {input('email', 'Work Email*', 'email', 'email')}
      {watch ? (
        <>
          {input('phone', 'Mobile Number*', 'tel', 'tel')}
          {input('organization', 'Your Company*', 'text', 'organization')}
        </>
      ) : (
        <>
          {select('date', 'Select Date', props.dates)}
          {select('time', 'Select Time', props.times)}
          {input('designation', 'Designation', 'text', 'organization-title')}
          <div className="wb-form__group">
            <textarea aria-label="Message" name="message" placeholder="Message" rows={4} />
          </div>
        </>
      )}
      <div className="wb-form__group wb-form__group--consent">
        <label className="wb-form__consent">
          <input aria-invalid={Boolean(errors.consent)} name="consent" type="checkbox" />
          <span>{props.consent}</span>
        </label>
        {msg('consent')}
      </div>
      {/* People never see this field; bots fill it. */}
      <input aria-hidden="true" autoComplete="off" className="wb-form__hp" name="website" tabIndex={-1} />
      <button className="wb-form__submit" disabled={busy} type="submit">
        {busy ? 'Please wait…' : watch ? 'Watch Now' : 'Register'} <Arrow />
      </button>
      {error ? (
        <p className="wb-form__error wb-form__msg" role="alert">
          {error}
        </p>
      ) : null}
      {done ? (
        <p className="wb-form__done wb-form__msg" role="status">
          {watch ? 'Thank you for showing your interest.' : 'Your submission was successful.'}
        </p>
      ) : null}
    </form>
  )
}
