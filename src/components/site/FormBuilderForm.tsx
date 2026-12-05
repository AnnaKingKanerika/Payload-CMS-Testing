'use client'

import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'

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
  /** The form's title: popups set to open after this form listen for it (src/components/site/popups). */
  formName?: string
  /** "Protect with reCAPTCHA" on the form (default on): an invisible reCAPTCHA v3 token goes with the submit. */
  recaptcha?: boolean
  /** Admin preview (src/app/(frontend)/form-preview): Submit only checks the fields, nothing is sent. */
  preview?: boolean
}

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY

type Grecaptcha = { ready: (cb: () => void) => void; execute: (key: string, opts: { action: string }) => Promise<string> }

/** Loads Google's reCAPTCHA v3 script once per page. */
function loadRecaptcha(): Promise<Grecaptcha | null> {
  if (!SITE_KEY || typeof window === 'undefined') return Promise.resolve(null)
  const w = window as unknown as { grecaptcha?: Grecaptcha; __kcRecaptcha?: Promise<Grecaptcha | null> }
  w.__kcRecaptcha ??= new Promise((resolve) => {
    const s = document.createElement('script')
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(SITE_KEY)}`
    s.async = true
    s.onload = () => (w.grecaptcha ? w.grecaptcha.ready(() => resolve(w.grecaptcha!)) : resolve(null))
    s.onerror = () => resolve(null)
    document.head.appendChild(s)
  })
  return w.__kcRecaptcha
}

/** Title of the page the form is on: its heading, else the browser title without " | Kanerika". */
function pageTitle(): string {
  const h1 = document.querySelector('h1')?.textContent?.trim()
  if (h1) return h1.replace(/\s+/g, ' ')
  return document.title.replace(/\s*[|–—-]\s*Kanerika.*$/i, '').trim()
}

/** {{page_title}} / {{page_url}} in a default value, filled in on the visitor's page. */
const fillTokens = (v: string, page: { title: string; url: string }) =>
  v.replace(/\{\{\s*page_title\s*\}\}/g, page.title).replace(/\{\{\s*page_url\s*\}\}/g, page.url)

/**
 * A Form Builder form on the website. Submits to /api/form-entries (Payload Form → Submissions), which
 * also sends the form's emails. Then shows the confirmation message or goes to the redirect page.
 */
export function FormBuilderForm({ formId, fields, submitLabel, confirmation, redirectTo, formName, recaptcha = true, preview = false }: Props) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState<{ title: string; url: string } | null>(null)
  const withRecaptcha = recaptcha && !preview && Boolean(SITE_KEY)

  useEffect(() => {
    setPage({ title: pageTitle(), url: window.location.href.split('#')[0] })
    if (withRecaptcha) void loadRecaptcha()
  }, [withRecaptcha])

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (preview) {
      setError('Preview: the fields are filled in correctly. Nothing was sent.')
      setState('error')
      return
    }
    setState('sending')
    setError(null)
    const formEl = e.currentTarget
    const data = new FormData(formEl)
    const submissionData = fields
      .filter((f) => f.name && f.blockType !== 'message')
      .map((f) => ({
        field: f.name!,
        value: f.blockType === 'checkbox' ? (data.get(f.name!) ? 'true' : 'false') : String(data.get(f.name!) ?? ''),
      }))
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (withRecaptcha) {
        const g = await loadRecaptcha()
        const token = g ? await g.execute(SITE_KEY!, { action: 'form_submit' }).catch(() => '') : ''
        if (token) headers['x-recaptcha-token'] = token
      }
      const here = page ?? { title: pageTitle(), url: window.location.href.split('#')[0] }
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
      <div className="fb-form__fields">
        {fields.map((f, i) => (
          <Field field={f} key={(f.name ?? f.blockType) + i + (page ? ':p' : '')} page={page} />
        ))}
      </div>
      {error ? (
        <p className="fb-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="fb-form__submit" disabled={state === 'sending'} type="submit">
        {state === 'sending' ? 'Sending…' : submitLabel}
      </button>
    </form>
  )
}

function Field({ field: f, page }: { field: BuilderField; page: { title: string; url: string } | null }) {
  const style = { '--fb-w': `${f.width || 100}%` } as React.CSSProperties
  if (f.blockType === 'message') return <div className="fb-form__message">{f.html}</div>
  const id = `fb-${f.name}`
  const label = f.label || f.name
  const common = { id, name: f.name, required: Boolean(f.required) }
  const raw = f.defaultValue == null ? undefined : String(f.defaultValue)
  // {{page_title}} is filled in once the page is known (after the first render in the browser).
  const def = raw && /\{\{\s*page_(title|url)\s*\}\}/.test(raw) ? (page ? fillTokens(raw, page) : '') : raw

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
    case 'checkbox':
      return (
        <div className="fb-form__field fb-form__field--check" style={style}>
          <label htmlFor={id}>
            <input {...common} defaultChecked={f.defaultValue === true || def === 'true'} type="checkbox" /> {label}
            {f.required ? <span className="fb-form__req">*</span> : null}
          </label>
        </div>
      )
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
