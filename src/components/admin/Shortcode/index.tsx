'use client'

import React, { useState } from 'react'

/**
 * A shortcode editors copy into the Content (like WordPress shortcodes), e.g. [webinar_speakers]:
 * the code, a Copy button and a help line. Layout only: nothing is stored.
 */
export function Shortcode({ code, help, label = 'Shortcode' }: { code: string; help?: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Older browsers / no permission: select the text so Ctrl+C works.
      const el = document.getElementById(`kc-shortcode-${code}`)
      if (el) window.getSelection()?.selectAllChildren(el)
      return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="field-type kc-shortcode" style={{ marginBottom: 'var(--base)' }}>
      <span className="field-label">{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <code
          id={`kc-shortcode-${code}`}
          style={{ padding: '6px 10px', border: '1px solid var(--theme-elevation-150)', borderRadius: 4, background: 'var(--theme-elevation-50)', userSelect: 'all' }}
        >
          {code}
        </code>
        <button className="btn btn--style-secondary btn--size-small" onClick={copy} style={{ margin: 0 }} type="button">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {help ? <div className="field-description">{help}</div> : null}
    </div>
  )
}
