'use client'

import { useRouter } from 'next/navigation'
import React, { useEffect, useRef } from 'react'

/**
 * Custom HTML with "Allow scripts": HTML set with innerHTML never runs its <script> tags, so each
 * one is re-created after the HTML is in the page (as WordPress output would run them).
 */
export function HtmlWithScripts({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = html
    for (const old of [...el.querySelectorAll('script')]) {
      const s = document.createElement('script')
      for (const a of [...old.attributes]) s.setAttribute(a.name, a.value)
      s.text = old.text
      old.replaceWith(s)
    }
  }, [html])
  return <div className="kb-w-html" ref={ref} />
}

/** "As dropdown" for term lists: choosing a term opens its archive. */
export function TermDropdown({ label, options }: { label: string; options: { label: string; value: string }[] }) {
  const router = useRouter()
  return (
    <select aria-label={label} className="kb-w-dropdown" defaultValue="" onChange={(e) => e.target.value && router.push(e.target.value)}>
      <option disabled value="">
        {label}
      </option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
