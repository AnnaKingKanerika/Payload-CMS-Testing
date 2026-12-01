'use client'

import { useEffect } from 'react'

/**
 * "[Name] is already working on it" (Payload's document lock dialog, texts in payload.config.ts):
 * Payload shows the other person's e-mail address; this shows their Display Name instead.
 * Rendered with the admin header, so it watches every admin page.
 */
export function LockedByName() {
  useEffect(() => {
    const names = new Map<string, Promise<string | null>>()
    const nameOf = (email: string) => {
      if (!names.has(email))
        names.set(
          email,
          fetch(`/api/users?where[email][equals]=${encodeURIComponent(email)}&limit=1&depth=0`, { credentials: 'include' })
            .then((r) => (r.ok ? r.json() : null))
            .then((d: { docs?: { name?: string | null }[] } | null) => d?.docs?.[0]?.name?.trim() || null)
            .catch(() => null),
        )
      return names.get(email)!
    }
    const swap = () => {
      document.querySelectorAll<HTMLElement>('.document-locked__content strong, .document-take-over__content strong').forEach((el) => {
        const text = el.textContent?.trim() ?? ''
        if (!text.includes('@') || el.dataset.kcName) return
        el.dataset.kcName = '1'
        void nameOf(text).then((name) => {
          if (name) el.textContent = name
        })
      })
    }
    const observer = new MutationObserver(swap)
    observer.observe(document.body, { childList: true, subtree: true })
    swap()
    return () => observer.disconnect()
  }, [])
  return null
}
