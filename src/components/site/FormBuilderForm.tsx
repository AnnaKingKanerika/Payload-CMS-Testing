'use client'

import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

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
}

/**
 * A Form Builder form on the website. Submits to /api/form-entries (Payload Form → Submissions), which
 * also sends the form's emails. Then shows the confirmation message or goes to the redirect page.
 */
export function FormBuilderForm({ formId, fields, submitLabel, confirmation, redirectTo, formName }: Props) {
  const router = useRouter()
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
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
      const res = await fetch('/api/form-entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ form: formId, submissionData }),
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
          <Field field={f} key={(f.name ?? f.blockType) + i} />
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

function Field({ field: f }: { field: BuilderField }) {
  const style = { '--fb-w': `${f.width || 100}%` } as React.CSSProperties
  if (f.blockType === 'message') return <div className="fb-form__message">{f.html}</div>
  const id = `fb-${f.name}`
  const label = f.label || f.name
  const common = { id, name: f.name, required: Boolean(f.required) }
  const def = f.defaultValue == null ? undefined : String(f.defaultValue)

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
