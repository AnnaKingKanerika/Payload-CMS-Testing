'use client'

import type { DefaultCellComponentProps } from 'payload'
import React from 'react'

import './index.scss'

const LABELS: Record<string, string> = { new: 'New', read: 'Read', spam: 'Spam' }

/**
 * Status column of Payload Form → Submissions, as in WordPress Flamingo: "New" as a bold badge
 * (and its row in bold, see index.scss), "Spam" as a red badge, "Read" as plain text.
 * An entry saved before Status existed has no value and counts as new.
 */
export function SubmissionStatusCell({ cellData }: DefaultCellComponentProps) {
  const status = typeof cellData === 'string' && LABELS[cellData] ? cellData : 'new'
  return <span className={`kc-entry-status kc-entry-status--${status}`}>{LABELS[status]}</span>
}
