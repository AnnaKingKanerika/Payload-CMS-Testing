'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

import './index.scss'

const STORAGE_KEY = 'kc-metaboxes'
/** A hidden box with a field error (Payload marks the box and the field). */
const ERRORS = [
  ':scope > .kc-metabox.collapsible-field--has-error',
  ':scope > .group-field.group-field--has-error',
  ':scope > .kc-metabox .error',
  ':scope > .group-field .error',
].join(', ')

/** True when there are boxes below the editor for this post (ACF boxes or SEO). */
const hasBoxes = (fields: Element) => Boolean(fields.querySelector(':scope > .kc-metabox, :scope > .group-field'))

/**
 * Gutenberg's "Meta Boxes" pane: one bar between the writing area and the boxes below it (ACF
 * field groups and SEO): its title and an arrow. Click it to hide the boxes and get the whole page for writing, click it
 * again to show them. The bar stays at the bottom of the screen while you write, and the choice
 * is remembered in this browser. Boxes open by themselves when one of their fields has an error.
 */
export function MetaBoxesToggle() {
  const ref = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(true)
  const [any, setAny] = useState(false)

  // The remembered choice (after mounting, so the server and browser render the same thing).
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'closed') setOpen(false)
    } catch {
      /* storage blocked: stay open */
    }
  }, [])

  // Hide or show the boxes: a class on the list of fields the bar sits in.
  useEffect(() => {
    const fields = ref.current?.parentElement
    fields?.classList.toggle('kc-meta-collapsed', !open)
    return () => fields?.classList.remove('kc-meta-collapsed')
  }, [open])

  // Boxes appear and disappear with the category; open them when a field inside shows an error.
  useEffect(() => {
    const fields = ref.current?.parentElement
    if (!fields) return
    const update = () => {
      setAny(hasBoxes(fields))
      if (fields.classList.contains('kc-meta-collapsed') && fields.querySelector(ERRORS)) {
        setOpen(true)
      }
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(fields, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  // Set by a click that opens the boxes: once they are shown, scroll to them.
  const scrollToBoxes = useRef(false)
  useEffect(() => {
    if (!open || !scrollToBoxes.current) return
    scrollToBoxes.current = false
    // The first box, not the bar: a bar stuck to the bottom of the screen counts as "in view",
    // so scrolling to it would not move the page.
    const first = ref.current?.nextElementSibling as HTMLElement | null
    requestAnimationFrame(() => (first ?? ref.current)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }, [open])

  const toggle = useCallback(() => {
    setOpen((o) => {
      const next = !o
      try {
        localStorage.setItem(STORAGE_KEY, next ? 'open' : 'closed')
      } catch {
        /* not remembered */
      }
      if (next) scrollToBoxes.current = true
      return next
    })
  }, [])

  if (!any) return <div className="kc-metaboxes kc-metaboxes--empty" ref={ref} />

  return (
    <div className={`kc-metaboxes${open ? ' kc-metaboxes--open' : ''}`} ref={ref}>
      <button
        aria-expanded={open}
        aria-label={open ? 'Hide meta boxes' : 'Show meta boxes'}
        className="kc-metaboxes__bar"
        onClick={toggle}
        type="button"
      >
        <span className="kc-metaboxes__title">Meta Boxes</span>
        <svg aria-hidden="true" className="kc-metaboxes__chevron" height="20" viewBox="0 0 24 24" width="20">
          <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </button>
    </div>
  )
}
