'use client'

import React, { useEffect, useState } from 'react'

export type LocalTimeFormat = 'list' | 'date' | 'datetime'

/** The browser's time zone abbreviation, e.g. "IST", "GMT+5:30" when there is none. */
const zoneLabel = (d: Date) => {
  // en-US names India's zone "GMT+5:30"; en-IN calls it "IST".
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const locale = zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta' ? 'en-IN' : 'en-US'
  return new Intl.DateTimeFormat(locale, { timeZoneName: 'short' }).formatToParts(d).find((p) => p.type === 'timeZoneName')?.value ?? ''
}

/**
 * One way of showing a date in the admin: in the user's own time zone, labelled with it — the
 * same time zone the editor's date pickers use. Formatted in the browser only, after loading: the
 * server's time zone (UTC) would give a different text and break hydration (React error #418).
 *   list:     "2026/11/26 at 4:12 pm IST" (WordPress lists)
 *   date:     "November 26, 2026"
 *   datetime: "November 26, 2026, 4:12 pm IST"
 */
export function formatLocal(iso: string, format: LocalTimeFormat = 'list'): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  if (format === 'date') return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  if (format === 'datetime') {
    const s = d.toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
    return `${s.replace(/\s?(AM|PM)$/, (m) => m.toLowerCase())} ${zoneLabel(d)}`.trim()
  }
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  )
  return `${p.year}/${p.month}/${p.day} at ${p.hour}:${p.minute} ${(p.dayPeriod ?? '').toLowerCase()} ${zoneLabel(d)}`.trim()
}

export function LocalTime({ iso, format = 'list', fallback = '—' }: { iso: string | null | undefined; format?: LocalTimeFormat; fallback?: string }) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => setText(iso ? formatLocal(iso, format) : fallback), [iso, format, fallback])
  if (!iso) return <>{fallback}</>
  // Before the browser formats it: the ISO date (the same on server and browser).
  return <time dateTime={iso}>{text ?? iso.slice(0, 10)}</time>
}
