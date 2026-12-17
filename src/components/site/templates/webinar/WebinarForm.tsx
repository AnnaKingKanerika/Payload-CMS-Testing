'use client'

import React, { useId, useState } from 'react'

import type { WebinarSession } from './registerChoices'

import './webinar-form.css'
import { formHeaders } from '@/lib/forms/recaptchaClient'

import { CONSENT_MESSAGE, CONSENT_TEXT as CONSENT } from '@/lib/forms/consent'

type Props = {
  webinarId: number
  /** register: upcoming webinar (date, time, designation, message). watch: on-demand video. */
  kind: 'register' | 'watch'
  /** The marketing consent line (default: kanerika.com's). */
  consent?: string
  /** The webinar's dates ("Select Date" / "Select Time"); the first is chosen already. */
  sessions?: WebinarSession[]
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
 * then opens the recording of the chosen date in a new tab. Both forms show the webinar's dates,
 * the first one chosen already. Also in popup slides (src/components/site/popups).
 */
export function WebinarForm(props: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const uid = useId()
  const errId = (name: Field) => `${uid}-${name}-err`
  // A new key empties the form after sending (and brings the first date back).
  const [formKey, setFormKey] = useState(0)
  const watch = props.kind === 'watch'
  const sessions = props.sessions ?? []
  const [pick, setPick] = useState(0)
  const chosen = sessions[pick]
  const dates = [...new Set(sessions.map((s) => s.date).filter(Boolean))]
  const times = sessions.filter((s) => s.date === chosen?.date && s.time).map((s) => s.time)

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
      if (dates.length && !v('date')) e.date = REQUIRED
      if (times.length && !v('time')) e.time = REQUIRED
      if (!v('designation')) e.designation = REQUIRED
    }
    // Consent: ticked on load and required (src/lib/forms/consent.ts).
    if (f.get('consent') !== 'on') e.consent = CONSENT_MESSAGE
    setErrors(e)
    // The first field with a problem takes focus; its message is tied to it (aria-describedby).
    const first = Object.keys(e)[0]
    if (first) return void (form.elements.namedItem(first) as HTMLElement | null)?.focus()

    // The new tab opens now, while the click still counts as the visitor's own action.
    const tab = watch && props.hasVideo ? window.open('', '_blank') : null
    if (tab) tab.opener = null
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/next/webinar-form', {
        method: 'POST',
        headers: await formHeaders('webinar'),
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
      setPick(0)
      setFormKey((k) => k + 1)
      document.dispatchEvent(new CustomEvent('kc:form-sent', { detail: { form: watch ? 'On Demand Webinar' : 'Webinar Register Form', element: form } }))
    } catch (err) {
      tab?.close()
      setError((err as Error).message || 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  const msg = (name: Field) =>
    errors[name] ? (
      <span className="wb-form__error" id={errId(name)}>
        {errors[name]}
      </span>
    ) : null
  const describedBy = (name: Field) => (errors[name] ? errId(name) : undefined)
  const input = (name: Field, placeholder: string, type = 'text', autoComplete?: string) => (
    <div className="wb-form__group">
      <input
        aria-describedby={describedBy(name)}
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
  // Choosing a date moves to its first time; a time belongs to the chosen date.
  const choose = (name: 'date' | 'time', value: string) => {
    const at = sessions.findIndex((s) => (name === 'date' ? s.date === value : s.date === chosen?.date && s.time === value))
    if (at >= 0) setPick(at)
  }
  const select = (name: 'date' | 'time', label: string, options: string[]) => (
    <div className="wb-form__group wb-form__group--half">
      <span className="wb-form__select">
        <select
          aria-describedby={describedBy(name)}
          aria-invalid={Boolean(errors[name])}
          aria-label={label}
          name={name}
          onChange={(e) => choose(name, e.target.value)}
          value={(name === 'date' ? chosen?.date : chosen?.time) || ''}
        >
          <option value="">{label}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {/* "Dec 17, 2026" fits the half-width select; the entry keeps "December 17, 2026".
                  Times read "11:00 AM (EST)"; the entry keeps the WordPress value "11:00AM (EST)". */}
              {name === 'date' ? o.replace(/^([A-Z][a-z]{2})[a-z]+/, '$1') : o.replace(/(\d)(AM|PM)\b/, '$1 $2')}
            </option>
          ))}
        </select>
      </span>
      {msg(name)}
    </div>
  )

  return (
    // method="post": a form sent before the page's script is ready never puts the details in the address.
    <form action="/next/webinar-form" className="wb-form" key={formKey} method="post" noValidate onSubmit={onSubmit}>
      {input('name', 'Your Full Name*', 'text', 'name')}
      {input('email', 'Work Email*', 'email', 'email')}
      {watch ? (
        <>
          {input('phone', 'Mobile Number*', 'tel', 'tel')}
          {input('organization', 'Your Company*', 'text', 'organization')}
          {dates.length ? select('date', 'Select Date', dates) : null}
          {times.length ? select('time', 'Select Time', times) : null}
        </>
      ) : (
        <>
          {select('date', 'Select Date', dates)}
          {select('time', 'Select Time', times)}
          {input('designation', 'Designation', 'text', 'organization-title')}
          <div className="wb-form__group">
            <textarea aria-label="Message" name="message" placeholder="Message" rows={4} />
          </div>
        </>
      )}
      <div className="wb-form__group wb-form__group--consent">
        <label className="wb-form__consent">
          <input aria-describedby={describedBy('consent')} aria-invalid={Boolean(errors.consent)} defaultChecked name="consent" required type="checkbox" />
          <span>{props.consent ?? CONSENT}</span>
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
