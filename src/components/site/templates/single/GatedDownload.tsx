'use client'

import React, { useEffect, useId, useRef, useState } from 'react'

import { CONSENT_MESSAGE, CONSENT_TEXT } from '@/lib/forms/consent'

import { isEmail, isFreeMail, submitDownload } from './submitDownload'

type Errors = { name?: string; email?: string; consent?: string }

type Props = {
  postId: number
  title: string
  buttonLabel: string
  heading: string
  submitLabel: string
  consent: string
  formName: string
  businessEmailOnly: boolean
}

/**
 * "See Full Infographic": opens the download form (Elementor popup 77880). The entry is saved in
 * Form Submissions and the server answers with the post's download link, so the link is not in
 * the page itself; the file then opens in a new tab.
 */
export function GatedDownload(props: Props) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const uid = useId()
  const errId = (k: keyof Errors) => `${uid}-${k}-err`
  const err = (k: keyof Errors) =>
    errors[k] ? (
      <span className="pp-gate__error" id={errId(k)}>
        {errors[k]}
      </span>
    ) : null
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const check = (name: string, email: string, consent: boolean) => {
    const e: Errors = {}
    if (!name.trim()) e.name = 'Name cannot be empty'
    if (!isEmail(email)) e.email = 'Please enter a valid email address'
    else if (isFreeMail(email)) e.email = 'Please use your organization email'
    // Consent: ticked on load and required (src/lib/forms/consent.ts).
    if (!consent) e.consent = CONSENT_MESSAGE
    return e
  }

  const onSubmit = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    const name = String(f.get('name') ?? '')
    const email = String(f.get('email') ?? '')
    const e = check(name, email, f.get('consent') === 'on')
    setErrors(e)
    // The first field with a problem takes focus; its message is tied to it (aria-describedby).
    const first = Object.keys(e)[0]
    if (first) return void (ev.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus()
    setBusy(true)
    setError('')
    try {
      await submitDownload({
        postId: props.postId,
        name,
        email,
        consent: true,
        website: f.get('website'),
        form: props.formName,
        page: props.title,
      })
      setBusy(false)
      setOpen(false)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <button className="pp-btn" onClick={() => setOpen(true)} type="button">
        {props.buttonLabel}
      </button>
      <dialog
        aria-labelledby={`gate-${props.postId}`}
        className="pp-gate"
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        onClose={() => setOpen(false)}
        ref={dialogRef}
      >
        {open ? (
          <div className="pp-gate__box">
            <button aria-label="Close" className="pp-gate__close" onClick={() => setOpen(false)} type="button">
              ×
            </button>
            <p className="pp-gate__heading" id={`gate-${props.postId}`}>
              {props.heading}
            </p>
            <form noValidate onSubmit={onSubmit}>
              <div className="pp-gate__field">
                <input aria-describedby={errors.name ? errId('name') : undefined} aria-invalid={Boolean(errors.name)} aria-label="Full name" autoComplete="name" name="name" placeholder="Enter Your Full Name*" required />
                {err('name')}
              </div>
              <div className="pp-gate__field">
                <input
                  aria-describedby={errors.email ? errId('email') : undefined}
                  aria-invalid={Boolean(errors.email)}
                  aria-label="Organization email"
                  autoComplete="email"
                  name="email"
                  placeholder="Enter Your Organization Email*"
                  required
                  type="email"
                />
                {err('email')}
              </div>
              <div className="pp-gate__consent-row">
                <label className="pp-gate__consent">
                  <input aria-describedby={errors.consent ? errId('consent') : undefined} aria-invalid={Boolean(errors.consent)} defaultChecked name="consent" required type="checkbox" />
                  <span>{props.consent || CONSENT_TEXT}</span>
                </label>
                {err('consent')}
              </div>
              {/* People never see this field; bots fill it. */}
              <input aria-hidden="true" autoComplete="off" className="pp-gate__hp" name="website" tabIndex={-1} />
              {error ? (
                <p className="pp-gate__error" role="alert">
                  {error}
                </p>
              ) : null}
              <button className="pp-btn pp-btn--full" disabled={busy} type="submit">
                {busy ? 'Please wait…' : props.submitLabel}
              </button>
            </form>
          </div>
        ) : null}
      </dialog>
    </>
  )
}
