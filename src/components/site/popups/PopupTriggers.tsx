'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'

import { pathMatches } from '@/lib/site/pathMatch'

import type { PopupRule } from './types'

/** The window itself: its code and content are downloaded only when a popup opens. */
const PopupDialog = dynamic(() => import('./PopupDialog'), { ssr: false })

const KEY = 'kc-popup:'
const DAY = 86_400_000

/** May it open by itself now? (Not after the visitor sent its form, nor more often than set.) */
function due(r: PopupRule): boolean {
  try {
    if (localStorage.getItem(`${KEY}sent:${r.slug}`)) return false
    if (r.frequency === 'session') return !sessionStorage.getItem(KEY + r.slug)
    if (r.frequency === 'day') return Date.now() - Number(localStorage.getItem(KEY + r.slug) || 0) > DAY
  } catch {
    // Storage blocked: treat as a first visit.
  }
  return true
}
function remember(r: PopupRule) {
  try {
    if (r.frequency === 'session') sessionStorage.setItem(KEY + r.slug, '1')
    if (r.frequency === 'day') localStorage.setItem(KEY + r.slug, String(Date.now()))
  } catch {}
}

/** Opens a popup from links to #popup-<slug>, from its CSS selector, or by itself after its delay. */
export function PopupTriggers({ rules }: { rules: PopupRule[] }) {
  const path = usePathname()
  const [open, setOpen] = useState<string | null>(null)
  const close = useCallback(() => setOpen(null), [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null
      for (const r of rules) {
        let hit: Element | null | undefined = el?.closest(`a[href$="#popup-${r.slug}"]`)
        try {
          hit ||= r.selector ? el?.closest(r.selector) : null
        } catch {
          // An invalid selector typed in the admin: ignored.
        }
        if (hit) {
          e.preventDefault()
          setOpen(r.slug)
          return
        }
      }
    }
    document.addEventListener('click', onClick)
    const fromHash = location.hash.match(/^#popup-(.+)$/)?.[1]
    if (fromHash && rules.some((r) => r.slug === fromHash)) setOpen(fromHash)
    return () => document.removeEventListener('click', onClick)
  }, [rules])

  useEffect(() => {
    const timers = rules
      .filter((r) => r.delay !== null && !r.exclude.some((x) => pathMatches(path, x)) && due(r))
      .map((r) => setTimeout(() => (remember(r), setOpen((o) => o ?? r.slug)), (r.delay as number) * 1000))
    return () => timers.forEach(clearTimeout)
  }, [path, rules])

  return open ? <PopupDialog key={open} onClose={close} slug={open} /> : null
}
