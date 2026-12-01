'use client'

import { usePreferences } from '@payloadcms/ui'
import { useCallback, useEffect, useState } from 'react'

/** Payload preference key: the blocks this person inserted most recently (newest first). */
export const RECENT_PREFERENCE = 'kc-recent-blocks'

/** How many recent blocks the quick inserter shows. */
export const RECENT_MAX = 6

/** Shown until someone has inserted blocks of their own. */
export const DEFAULT_RECENT = ['paragraph', 'heading', 'list', 'image', 'callout', 'table']

// One list for the whole admin, so the sidebar and the quick inserter stay in step.
let cache: string[] | null = null
let loading: Promise<void> | null = null
const subscribers = new Set<() => void>()
const notify = () => subscribers.forEach((s) => s())

/**
 * The recently used blocks (item keys, newest first), saved per user in Payload preferences, and
 * remember(key) to record an insertion.
 */
export function useRecentBlocks() {
  const { getPreference, setPreference } = usePreferences()
  const [keys, setKeys] = useState<string[]>(cache ?? [])

  useEffect(() => {
    const update = () => setKeys(cache ?? [])
    subscribers.add(update)
    if (cache === null && !loading) {
      loading = getPreference<{ keys?: string[] }>(RECENT_PREFERENCE)
        .then((p) => {
          cache = Array.isArray(p?.keys) ? p.keys.slice(0, RECENT_MAX) : []
        })
        .catch(() => {
          cache = []
        })
        .finally(notify)
    } else update()
    return () => {
      subscribers.delete(update)
    }
  }, [getPreference])

  const remember = useCallback(
    (key: string) => {
      cache = [key, ...(cache ?? []).filter((k) => k !== key)].slice(0, RECENT_MAX)
      notify()
      void setPreference(RECENT_PREFERENCE, { keys: cache })
    },
    [setPreference],
  )

  return { keys, remember }
}
