'use client'

import '@fontsource-variable/inter'

import { Link, useConfig, useDocumentInfo, useEditDepth, useNav, usePreferences } from '@payloadcms/ui'
import { formatAdminURL, PREFERENCE_KEYS } from 'payload/shared'
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { inserterStore, useInserter } from '@/lexical/blockInserter/store'

import '@/lexical/blockInserter/sidebar.scss'
import './index.scss'

/** html classes while a post editor is open: full-width editing and the editor font. */
const HTML_CLASSES = ['kc-editing', 'kc-editor-font']

/**
 * Gutenberg-style full-screen editing for the WordPress content types (Posts, Pages, …):
 * - the admin side menu closes when an editor opens and opens again when you leave it
 *   (in memory only: the menu's saved open/closed preference is not changed);
 * - a "Back" button at the left of the toolbar returns to the list ("All Posts");
 * - the editor uses Inter (self-hosted, @fontsource-variable/inter) instead of the system font.
 * Shown in the toolbar (admin.components.edit.beforeDocumentControls); not inside drawers.
 */
export function EditorChrome() {
  const depth = useEditDepth()
  const { setNavOpen } = useNav()
  const { getPreference } = usePreferences()
  const { collectionSlug } = useDocumentInfo()
  const { config } = useConfig()
  const inDrawer = depth > 1

  useEffect(() => {
    if (inDrawer) return
    let alive = true
    const html = document.documentElement
    html.classList.add(...HTML_CLASSES)
    setNavOpen(false)
    // On a full page load the menu reads its saved state afterwards and could open again:
    // wait for that, then close it.
    void (async () => {
      await getPreference(PREFERENCE_KEYS.NAV)
      await new Promise((r) => setTimeout(r, 0))
      if (alive) setNavOpen(false)
    })()
    return () => {
      alive = false
      html.classList.remove(...HTML_CLASSES)
      setNavOpen(true)
    }
  }, [inDrawer, getPreference, setNavOpen])

  if (inDrawer || !collectionSlug) return null
  return <BackButton adminRoute={config.routes.admin} collectionSlug={collectionSlug} plural={config.collections.find((c) => c.slug === collectionSlug)?.labels?.plural} />
}

/**
 * The toolbar slot is next to Preview / Publish on the right, so the button is moved (a portal)
 * into the toolbar row itself, where CSS puts it first, at the far left.
 */
function BackButton({ adminRoute, collectionSlug, plural }: { adminRoute: string; collectionSlug: string; plural: unknown }) {
  const anchor = useRef<HTMLSpanElement>(null)
  const [row, setRow] = useState<Element | null>(null)
  useEffect(() => {
    setRow(anchor.current?.closest('.doc-controls__wrapper') ?? null)
  }, [])

  const label = `All ${typeof plural === 'string' ? plural : 'items'}`
  const link = (
    <Link
      aria-label={`Back to ${label}`}
      className="kc-back"
      href={formatAdminURL({ adminRoute, path: `/collections/${collectionSlug}` })}
      prefetch={false}
      title={`Back to ${label}`}
    >
      <svg aria-hidden="true" height="20" viewBox="0 0 24 24" width="20">
        <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
      <span>{label}</span>
    </Link>
  )
  return (
    <>
      <span hidden ref={anchor} />
      {row
        ? createPortal(
            <>
              {link}
              <InserterToggle />
            </>,
            row,
          )
        : null}
    </>
  )
}

/** "+": opens / closes the block library sidebar (only when this editor has one). */
function InserterToggle() {
  const { open, editor } = useInserter()
  if (!editor) return null
  return (
    <button
      aria-label={open ? 'Close block library' : 'Open block library'}
      aria-pressed={open}
      className="kc-ins-toggle"
      onClick={() => inserterStore.set({ open: !open })}
      title="Blocks"
      type="button"
    >
      <svg aria-hidden="true" height="20" viewBox="0 0 24 24" width="20">
        <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
      </svg>
    </button>
  )
}
