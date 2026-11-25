'use client'

import type { LexicalEditor } from '@payloadcms/richtext-lexical/lexical'
import { useSyncExternalStore } from 'react'

/**
 * Shared state of the block inserter: whether the sidebar is open, and the editor it inserts
 * into. The "+" button (editor toolbar, outside the editor) and the sidebar (inside it) use it.
 */
type State = { open: boolean; editor: LexicalEditor | null }

let state: State = { open: false, editor: null }
const listeners = new Set<() => void>()

export const inserterStore = {
  get: () => state,
  set(next: Partial<State>) {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

const SERVER: State = { open: false, editor: null }

export const useInserter = () => useSyncExternalStore(inserterStore.subscribe, inserterStore.get, () => SERVER)

/** Payload preference key: the sidebar's open / closed state, saved per user. */
export const INSERTER_PREFERENCE = 'kc-block-inserter'
