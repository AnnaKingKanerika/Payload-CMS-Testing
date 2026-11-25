'use client'

import React, { useState } from 'react'

/** "Copy" button of the Code block: copies the code to the clipboard. */
export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      className="kb-code__copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          // Clipboard blocked: nothing to do, the code can still be selected.
        }
      }}
      type="button"
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}
