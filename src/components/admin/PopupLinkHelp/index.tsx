'use client'

import { useFormFields } from '@payloadcms/ui'
import React from 'react'

import { Shortcode } from '../Shortcode'

/**
 * Popups' sidebar: the link that opens this popup, to paste into any button or link (Link field
 * of a button, a link in text, a menu item). Layout only: nothing is stored.
 */
export function PopupLinkHelp() {
  const slug = useFormFields(([fields]) => fields.slug?.value as string | undefined)
  if (!slug) return null
  return <Shortcode code={`#popup-${slug}`} label="Popup link" help="Use this as the link of any button or link: clicking it opens the popup." />
}
