'use client'

import { useField } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'
import React, { useLayoutEffect, useRef } from 'react'

import './index.scss'

/**
 * The big "Add title" on the editor canvas. A text area that grows with the title and wraps long
 * titles onto more lines (an input would scroll sideways). Still one line of text: Enter does not
 * add a line break, it moves on to the content.
 */
export const CanvasTitle: TextFieldClientComponent = ({ field, path }) => {
  const fieldPath = path ?? field.name
  const { value, setValue, showError, errorMessage } = useField<string>({ path: fieldPath })
  const ref = useRef<HTMLTextAreaElement>(null)

  // Height follows the text.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={`field-type text kc-canvas-title${showError ? ' error' : ''}`}>
      <label className="kc-canvas-title__label" htmlFor={`field-${fieldPath}`}>
        Title
      </label>
      <textarea
        aria-invalid={showError || undefined}
        id={`field-${fieldPath}`}
        name={fieldPath}
        onChange={(e) => setValue(e.target.value.replace(/\s*\n+\s*/g, ' '))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            // Like Gutenberg: Enter in the title goes to the content.
            ;(document.querySelector('[data-lexical-editor="true"]') as HTMLElement | null)?.focus()
          }
        }}
        placeholder="Add title"
        ref={ref}
        rows={1}
        value={value ?? ''}
      />
      {showError && errorMessage ? <p className="kc-canvas-title__error">{errorMessage}</p> : null}
    </div>
  )
}
