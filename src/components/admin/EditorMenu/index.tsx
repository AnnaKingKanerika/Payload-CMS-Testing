'use client'

import { PopupList, toast, useConfig, useDocumentInfo, useFormModified, useTranslation } from '@payloadcms/ui'
import { formatDate } from '@payloadcms/ui/shared'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { discardChanges, unpublishedStatus } from '../LeavePrompt'

import './styles.scss'

/** html class while a content editor is open: the header tabs move into the ⋮ menu (styles.scss). */
const HTML_CLASS = 'kc-compact-header'

/**
 * Items added to the editor's ⋮ menu (admin.components.edit.editMenuItems):
 * Edit · Versions (n) · API (the header tabs, moved here) · Discard changes (back to the published
 * version without leaving the editor).
 */
export function EditorMenuItems() {
  const { id, collectionSlug, hasPublishedDoc, versionCount } = useDocumentInfo()
  const { config } = useConfig()
  const router = useRouter()
  const modified = useFormModified()
  const [busy, setBusy] = useState(false)
  if (!id || !collectionSlug) return null

  const base = formatAdminURL({ adminRoute: config.routes.admin, path: `/collections/${collectionSlug}/${id}` })
  const discard = async () => {
    if (busy) return
    setBusy(true)
    try {
      const status = await unpublishedStatus(collectionSlug, id)
      if (!status.changed && !modified) {
        toast.info('There are no unpublished changes: the editor shows the published version.')
        return
      }
      if (!window.confirm('Discard all unpublished changes and go back to the published version?')) return
      await discardChanges(collectionSlug, id)
      toast.success('Changes discarded.')
      window.location.reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Discarding failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PopupList.Button id="kc-menu-edit" onClick={() => router.push(base)}>
        Edit
      </PopupList.Button>
      <PopupList.Button id="kc-menu-versions" onClick={() => router.push(`${base}/versions`)}>
        Versions{typeof versionCount === 'number' && versionCount > 0 ? ` (${versionCount})` : ''}
      </PopupList.Button>
      <PopupList.Button id="kc-menu-api" onClick={() => router.push(`${base}/api`)}>
        API
      </PopupList.Button>
      {hasPublishedDoc ? (
        <PopupList.Button id="kc-menu-discard" onClick={() => void discard()}>
          {busy ? 'Discarding…' : 'Discard changes'}
        </PopupList.Button>
      ) : null}
    </>
  )
}

/**
 * "Last Modified" and "Created" at the top right of the editor header, where the Edit / Versions /
 * API tabs were (they are in the ⋮ menu now): frees the toolbar below. Shown in the toolbar slot
 * (admin.components.edit.beforeDocumentControls) and drawn into the header.
 */
export function EditorHeaderMeta() {
  const { id, data } = useDocumentInfo()
  const { config } = useConfig()
  const { i18n } = useTranslation()
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!id) return
    document.documentElement.classList.add(HTML_CLASS)
    // The header's title row (title, then the tabs, hidden now): the dates go at its end.
    const header = document.querySelector<HTMLElement>('.doc-header__header') ?? document.querySelector<HTMLElement>('.doc-header')
    if (header) {
      let slot = header.querySelector<HTMLElement>('.kc-header-meta')
      if (!slot) {
        slot = document.createElement('div')
        slot.className = 'kc-header-meta'
        header.appendChild(slot)
      }
      setHost(slot)
    }
    return () => {
      document.documentElement.classList.remove(HTML_CLASS)
      document.querySelector('.kc-header-meta')?.remove()
    }
  }, [id])

  if (!id || !host) return null
  const pattern = config.admin.dateFormat
  const updated = data?.updatedAt ? formatDate({ date: data.updatedAt as string, i18n, pattern }) : null
  const created = data?.createdAt ? formatDate({ date: data.createdAt as string, i18n, pattern }) : null
  return createPortal(
    <ul className="kc-header-meta__list">
      {updated ? (
        <li>
          <span className="kc-header-meta__label">Last Modified:</span> <span className="kc-header-meta__value">{updated}</span>
        </li>
      ) : null}
      {created ? (
        <li>
          <span className="kc-header-meta__label">Created:</span> <span className="kc-header-meta__value">{created}</span>
        </li>
      ) : null}
    </ul>,
    host,
  )
}
