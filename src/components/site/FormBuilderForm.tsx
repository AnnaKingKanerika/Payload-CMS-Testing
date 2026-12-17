'use client'

import { useRouter } from 'next/navigation'
import React, { useEffect, useId, useState } from 'react'

import { BUSINESS_EMAIL_MESSAGE, isFreeMail, PHONE_PATTERN } from '@/lib/forms/businessEmail'
import { CONSENT_FIELD, CONSENT_TEXT, isConsentName } from '@/lib/forms/consent'
import { FORM_TOPIC_TOKEN, hasFormTopicToken } from '@/lib/forms/formTopic'
import { loadRecaptcha, recaptchaToken } from '@/lib/forms/recaptchaClient'

import { pageFormTopic } from './FormTopic'
import { TRAP_NAME } from '@/lib/forms/ajaxGuard'

/** A Form Builder field, as stored in the form's "fields" blocks. */
export type BuilderField = {
  blockType: string
  name?: string
  label?: string | null
  required?: boolean | null
  width?: number | null
  defaultValue?: string | number | boolean | null
  placeholder?: string | null
  options?: { label: string; value: string }[] | null
  /** "message" blocks: rich text, already drawn on the server. */
  html?: React.ReactNode
}

type Props = {
  formId: number | string
  fields: BuilderField[]
  submitLabel: string
  /** Confirmation message (drawn on the server), shown after a successful submit. */
  confirmation: React.ReactNode
  redirectTo: string | null
  /** The form's title, sent with the "kc:form-sent" event. */
  formName?: string
  /** "Protect with reCAPTCHA" on the form (default on): an invisible reCAPTCHA v3 token goes with the submit. */
  recaptcha?: boolean
  /** Admin preview (src/app/(frontend)/form-preview): Submit only checks the fields, nothing is sent. */
  preview?: boolean
}

/** Title of the page the form is on: its heading, else the browser title without " | Kanerika". */
function pageTitle(): string {
  const h1 = document.querySelector('h1')?.textContent?.trim()
  if (h1) return h1.replace(/\s+/g, ' ')
  return document.title.replace(/\s*[|–—-]\s*Kanerika.*$/i, '').trim()
}

type PageInfo = { title: string; url: string; topic: string | null }

/**
 * {{page_title}} / {{page_url}} / {{form_topic}} in a default value, filled in on the visitor's page.
 * {{form_topic}} is the page's Form topic (Pages → Form topic); on a page without one the whole
 * default value is left out ("I need help with {{form_topic}} solutions." → empty box).
 */
const fillTokens = (v: string, page: PageInfo) => {
  if (hasFormTopicToken(v) && !page.topic) return ''
  return v
    .replace(FORM_TOPIC_TOKEN, page.topic ?? '')
    .replace(/\{\{\s*page_title\s*\}\}/g, page.title)
    .replace(/\{\{\s*page_url\s*\}\}/g, page.url)
}

/**
 * A Form Builder form on the website. Submits to /api/form-entries (Payload Form → Submissions), which
 * also sends the form's emails. Then shows the confirmation message or goes to the redirect page.
 */
export function FormBuilderForm({ formId, fields, submitLabel, confirmation, redirectTo, formName, recaptcha = true, preview = false }: Props) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState<PageInfo | null>(null)
  // The email field the business-email check refused: marked invalid and pointed at the message.
  const [badField, setBadField] = useState<string | null>(null)
  const errorId = `${useId()}-error`
  const withRecaptcha = recaptcha && !preview
  // Consent box (src/lib/forms/consent.ts): the form's own consent checkbox (Field ID with "consent",
  // "agree", …), else one added here, after the fields. Ticked on load and required either way.
  const ownConsent = fields.some((f) => f.blockType === 'checkbox' && isConsentName(f.name))

  useEffect(() => {
    setPage({ title: pageTitle(), url: window.location.href.split('#')[0], topic: pageFormTopic() })
    if (withRecaptcha) void loadRecaptcha()
  }, [withRecaptcha])

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // Work emails only, as on every form (the server checks too: src/lib/forms/businessEmail.ts).
    const filled = new FormData(e.currentTarget)
    const freeMail = fields.find((f) => f.name && (f.blockType === 'email' || /mail/i.test(f.name)) && isFreeMail(String(filled.get(f.name) ?? '')))
    setBadField(freeMail?.name ?? null)
    if (freeMail) {
      ;(e.currentTarget.elements.namedItem(freeMail.name!) as HTMLElement | null)?.focus()
      setError(BUSINESS_EMAIL_MESSAGE)
      setState('error')
      return
    }
    if (preview) {
      setError('Preview: the fields are filled in correctly. Nothing was sent.')
      setState('error')
      return
    }
    const formEl = e.currentTarget
    const data = new FormData(formEl)
    // A trap filled in (the built-in one below, or a Honeypot field): a bot. Nothing is sent, no reply.
    const traps = [TRAP_NAME, ...fields.filter((f) => f.blockType === 'honeypot' && f.name).map((f) => f.name!)]
    if (traps.some((n) => String(data.get(n) ?? '').trim())) return
    setState('sending')
    setError(null)
    const submissionData = fields
      .filter((f) => f.name && f.blockType !== 'message')
      .map((f) => ({
        field: f.name!,
        value: f.blockType === 'checkbox' ? (data.get(f.name!) ? 'true' : 'false') : String(data.get(f.name!) ?? ''),
      }))
    if (!ownConsent) submissionData.push({ field: CONSENT_FIELD, value: data.get(CONSENT_FIELD) ? 'true' : 'false' })
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (withRecaptcha) {
        const token = await recaptchaToken()
        if (token) headers['x-recaptcha-token'] = token
      }
      const here = page ?? { title: pageTitle(), url: window.location.href.split('#')[0], topic: pageFormTopic() }
      const res = await fetch('/api/form-entries', {
        method: 'POST',
        headers,
        // The page it was sent from: saved with the entry (Page title / Page URL) and in emails.
        body: JSON.stringify({ form: formId, submissionData, page: here.title, pageUrl: here.url }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.errors?.[0]?.message || 'Something went wrong. Please try again.')
      }
      document.dispatchEvent(new CustomEvent('kc:form-sent', { detail: { form: formName ?? String(formId), element: formEl } }))
      if (redirectTo) return router.push(redirectTo)
      setState('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setState('error')
    }
  }

  if (state === 'done') return <div className="fb-form__done">{confirmation}</div>

  return (
    <form className="fb-form" onSubmit={onSubmit}>
      {/* Built-in spam trap on every form, besides any Honeypot field the form has: people never see it. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <input autoComplete="off" defaultValue="" name={TRAP_NAME} tabIndex={-1} type="text" />
      </div>
      <div className="fb-form__fields">
        {fields.map((f, i) => (
          <Field
            errorId={error && badField === f.name ? errorId : undefined}
            field={f}
            key={(f.name ?? f.blockType) + i + (page ? ':p' : '')}
            page={page}
          />
        ))}
        {ownConsent ? null : (
          <Field field={{ blockType: 'checkbox', name: CONSENT_FIELD, label: CONSENT_TEXT, required: true, defaultValue: true }} page={page} />
        )}
      </div>
      {error ? (
        <p className="fb-form__error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
      <button className="fb-form__submit" disabled={state === 'sending'} type="submit">
        {state === 'sending' ? 'Sending…' : submitLabel}
      </button>
    </form>
  )
}

function Field({ field: f, page, errorId }: { field: BuilderField; page: PageInfo | null; errorId?: string }) {
  const style = { '--fb-w': `${f.width || 100}%` } as React.CSSProperties
  if (f.blockType === 'message') return <div className="fb-form__message">{f.html}</div>
  // Honeypot (spam trap): off screen and skipped by keyboard and screen readers, so people leave it
  // empty; bots that fill every box are refused by the server (src/lib/forms/submissionChecks.ts).
  if (f.blockType === 'honeypot')
    return (
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor={`fb-${f.name}`}>Leave this empty</label>
        <input autoComplete="off" defaultValue="" id={`fb-${f.name}`} name={f.name} tabIndex={-1} type="text" />
      </div>
    )
  const id = `fb-${f.name}`
  const label = f.label || f.name
  const common = {
    id,
    name: f.name,
    required: Boolean(f.required),
    ...(errorId ? { 'aria-invalid': true as const, 'aria-describedby': errorId } : {}),
  }
  const raw = f.defaultValue == null ? undefined : String(f.defaultValue)
  // {{page_title}} is filled in once the page is known (after the first render in the browser).
  const def = raw && /\{\{\s*(page_title|page_url|form_topic)\s*\}\}/.test(raw) ? (page ? fillTokens(raw, page) : '') : raw

  let input: React.ReactNode
  switch (f.blockType) {
    case 'textarea':
      input = <textarea {...common} defaultValue={def} placeholder={f.placeholder ?? undefined} rows={4} />
      break
    // Country / State have no option list in the form: they are typed in (default branch).
    case 'select':
      input = (
        <select {...common} defaultValue={def ?? ''}>
          <option disabled value="">
            {f.placeholder || 'Select…'}
          </option>
          {(f.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )
      break
    case 'radio':
      return (
        <fieldset className="fb-form__field fb-form__field--radio" style={style}>
          <legend>
            {label}
            {f.required ? <span className="fb-form__req">*</span> : null}
          </legend>
          {(f.options ?? []).map((o) => (
            <label key={o.value}>
              <input defaultChecked={def === o.value} name={f.name} required={Boolean(f.required)} type="radio" value={o.value} /> {o.label}
            </label>
          ))}
        </fieldset>
      )
    case 'checkbox': {
      // The consent box: ticked on load and required (src/lib/forms/consent.ts).
      const consent = isConsentName(f.name)
      return (
        <div className={`fb-form__field fb-form__field--check${consent ? ' fb-form__field--consent' : ''}`} style={style}>
          <label htmlFor={id}>
            <input {...common} defaultChecked={consent || f.defaultValue === true || def === 'true'} required={consent || common.required} type="checkbox" />{' '}
            <span>
              {label}
              {f.required || consent ? <span className="fb-form__req">*</span> : null}
            </span>
          </label>
        </div>
      )
    }
    case 'phone':
      // Phone keypad on mobile; digits, +, spaces, dashes, dots and brackets (as the server checks).
      input = (
        <input
          {...common}
          autoComplete="tel"
          defaultValue={def}
          inputMode="tel"
          pattern={PHONE_PATTERN}
          placeholder={f.placeholder ?? undefined}
          title="A phone number, e.g. +1 555 123 4567"
          type="tel"
        />
      )
      break
    default: {
      const type = f.blockType === 'email' ? 'email' : f.blockType === 'number' ? 'number' : f.blockType === 'date' ? 'date' : 'text'
      input = <input {...common} defaultValue={def} placeholder={f.placeholder ?? undefined} type={type} />
    }
  }
  return (
    <div className="fb-form__field" style={style}>
      <label htmlFor={id}>
        {label}
        {f.required ? <span className="fb-form__req">*</span> : null}
      </label>
      {input}
    </div>
  )
}
