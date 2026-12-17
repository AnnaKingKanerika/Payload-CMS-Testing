'use client'

import { useFormFields } from '@payloadcms/ui'
import type { DefaultCellComponentProps } from 'payload'
import React from 'react'

import './index.scss'

/** New redirect with this Old URL filled in (RedirectSummary reads ?from= on the create screen). */
export const createRedirectHref = (path: string) => `/admin/collections/redirects/create?${new URLSearchParams({ from: path, note: 'From the 404 log' }).toString()}`

/** Tools → 404 Log, Action column: "Create redirect" for the row's URL. */
export function CreateRedirectCell({ rowData }: DefaultCellComponentProps) {
  const path = typeof rowData?.path === 'string' ? rowData.path : ''
  if (!path) return null
  return (
    <a className="kc-404-action" href={createRedirectHref(path)} onClick={(e) => e.stopPropagation()}>
      Create redirect
    </a>
  )
}

/** A 404 entry's screen: the same button, under the URL. */
export function CreateRedirectField() {
  const path = useFormFields(([fields]) => fields.path?.value as string | undefined)
  if (!path) return null
  return (
    <p className="kc-404-field">
      <a className="kc-404-action kc-404-action--button" href={createRedirectHref(path)}>
        Create redirect for this URL
      </a>
      <a className="kc-404-check" href={path} rel="noopener noreferrer" target="_blank">
        Open on the website
      </a>
    </p>
  )
}
