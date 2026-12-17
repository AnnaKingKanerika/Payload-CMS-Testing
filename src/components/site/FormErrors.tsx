'use client'

import { useEffect } from 'react'

/**
 * Inline errors for the site's forms (Elementor forms in imported pages, Form Builder forms, the contact
 * section). When the browser finds a field invalid on submit, the message is shown under that field
 * instead of the browser's one-at-a-time bubble, the field gets aria-invalid="true" and points to the
 * message with aria-describedby, and the first invalid field takes focus. The message clears as soon as
 * the field is valid again. Only reacts to the browser's own validation ("invalid" events), so forms that
 * validate themselves (noValidate) and every submit handler, including the business-email check, are
 * unchanged: a form only submits once all its fields are valid, as before.
 */
const ERR = 'kc-field-error'
let uid = 0

const errorId = (field: HTMLElement) => {
  if (!field.dataset.kcErrId) field.dataset.kcErrId = `kc-err-${++uid}`
  return field.dataset.kcErrId
}

/** The message element: after the field's own wrapper, so it sits under the field in every layout. */
const anchorOf = (field: HTMLElement) =>
  field.closest<HTMLElement>('.elementor-field-group, .fb-form__field, .gs-form__group, .kc-consent, .kc-consent-anchor') ?? field

/** Shows `message` (default: the browser's own) under the field. Also for scripts that check a field themselves. */
export function showFieldError(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, message = field.validationMessage) {
  const id = errorId(field)
  let msg = document.getElementById(id)
  if (!msg) {
    msg = document.createElement('span')
    msg.id = id
    msg.className = ERR
    const anchor = anchorOf(field)
    if (anchor === field) field.insertAdjacentElement('afterend', msg)
    else anchor.appendChild(msg)
  }
  msg.textContent = message
  field.setAttribute('aria-invalid', 'true')
  const by = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
  if (!by.includes(id)) field.setAttribute('aria-describedby', [...by, id].join(' '))
}

export function clearFieldError(field: HTMLElement) {
  const id = field.dataset.kcErrId
  if (!id) return
  document.getElementById(id)?.remove()
  field.removeAttribute('aria-invalid')
  const by = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== id)
  if (by.length) field.setAttribute('aria-describedby', by.join(' '))
  else field.removeAttribute('aria-describedby')
}

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isField = (t: EventTarget | null): t is Field =>
  t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement

export function FormErrors() {
  useEffect(() => {
    let focusedThisRound = false
    // "invalid" does not bubble: listen in the capture phase. One submit fires it once per invalid field.
    const onInvalid = (e: Event) => {
      const field = e.target
      if (!isField(field) || !field.form || field.form.noValidate) return
      e.preventDefault() // no browser bubble: the message is on the page instead
      showFieldError(field)
      if (!focusedThisRound) {
        focusedThisRound = true
        field.focus()
        // One submit fires all its "invalid" events in a row, in the same task.
        queueMicrotask(() => (focusedThisRound = false))
      }
    }
    const onEdit = (e: Event) => {
      const field = e.target
      if (!isField(field) || field.getAttribute('aria-invalid') !== 'true') return
      if (field.checkValidity()) clearFieldError(field)
      else showFieldError(field)
    }
    // A reset (e.g. after a successful send) clears the messages too.
    const onReset = (e: Event) => {
      const form = e.target
      if (form instanceof HTMLFormElement) form.querySelectorAll<HTMLElement>('[aria-invalid="true"]').forEach(clearFieldError)
    }
    document.addEventListener('invalid', onInvalid, true)
    document.addEventListener('input', onEdit, true)
    document.addEventListener('change', onEdit, true)
    document.addEventListener('reset', onReset, true)
    return () => {
      document.removeEventListener('invalid', onInvalid, true)
      document.removeEventListener('input', onEdit, true)
      document.removeEventListener('change', onEdit, true)
      document.removeEventListener('reset', onReset, true)
    }
  }, [])
  return null
}
