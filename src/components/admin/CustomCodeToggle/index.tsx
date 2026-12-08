'use client'

import type { DefaultCellComponentProps } from 'payload'

import { toast, useConfig } from '@payloadcms/ui'
import React, { useState } from 'react'

import './index.scss'

/**
 * Tools → Custom Codes list, "Switched on" column: a switch that turns a snippet on or off
 * without opening it. Asks first, because a switched-on snippet runs for every visitor.
 */
export function CustomCodeToggle({ cellData, rowData }: DefaultCellComponentProps) {
  const { config } = useConfig()
  const [on, setOn] = useState(Boolean(cellData))
  const [busy, setBusy] = useState(false)
  const row = rowData as { id?: number | string; title?: string }

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || row.id === undefined) return
    const next = !on
    const name = row.title ? `"${row.title}"` : 'this snippet'
    const question = next
      ? `Switch on ${name}? It will run on the website for every visitor from the next page load.`
      : `Switch off ${name}? It will stop running on the website from the next page load.`
    if (!window.confirm(question)) return

    setBusy(true)
    setOn(next)
    try {
      const res = await fetch(`${config.serverURL ?? ''}${config.routes.api}/custom-code/${row.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { errors?: { message?: string }[] } | null
        throw new Error(body?.errors?.[0]?.message || `Error ${res.status}`)
      }
      toast.success(`${row.title ?? 'Snippet'} switched ${next ? 'on' : 'off'}.`)
    } catch (err) {
      setOn(!next)
      toast.error(`Could not switch ${next ? 'on' : 'off'}: ${(err as Error).message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      aria-checked={on}
      aria-label={on ? 'Switched on. Click to switch off.' : 'Switched off. Click to switch on.'}
      className={`kc-code-toggle${on ? ' kc-code-toggle--on' : ''}`}
      disabled={busy}
      onClick={toggle}
      role="switch"
      type="button"
    >
      <span className="kc-code-toggle__track">
        <span className="kc-code-toggle__thumb" />
      </span>
      <span className="kc-code-toggle__label">{on ? 'On' : 'Off'}</span>
    </button>
  )
}
