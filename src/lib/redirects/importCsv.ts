import { GONE_TYPE, normaliseFrom, redirectClash, redirectLoop, sitePath, type RuleForCheck } from './fields'
import { exactKey } from './rules'

/**
 * Tools → Redirects → "Import from WordPress": a CSV exported from WordPress's Redirection plugin
 * (Tools → Redirection → Import/Export → Export → CSV), read and checked the same way a redirect saved
 * by hand is (src/lib/redirects/fields.ts): Old URL made a path, regex must compile, no second rule
 * for the same Old URL, no circle or loop. Used by /next/redirect-import for the preview and the import.
 *
 * Formats, told apart by the header row:
 * - Redirection: source, target, regex, code, type, hits, title, status (any order, more columns ignored);
 * - this site's own export: from, to.url (or to_url / newUrl), type, isPattern, enabled, note, hits;
 * - no header: source, target[, code].
 */

/** A redirect ready to be created. */
export type ImportRedirect = {
  from: string
  isPattern: boolean
  /** "301", "302", "307", "308" or "410". */
  type: string
  /** Custom New URL; empty for 410. */
  to: string
  enabled: boolean
  note: string
  hits: number
}

export type ImportRow = {
  /** Line in the file (1 = header). */
  line: number
  from: string
  to: string
  status: 'add' | 'duplicate' | 'error'
  reason?: string
  redirect?: ImportRedirect
}

export type ImportPlan = { format: 'redirection' | 'payload' | 'plain'; rows: ImportRow[] }

/** RFC 4180 CSV: quoted cells with "" for a quote, commas and line breaks inside quotes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const s = text.replace(/^﻿/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const CODES = ['301', '302', '307', '308', '410']
const yes = (v: string | undefined) => /^(1|true|yes|y|on|enabled|active)$/i.test((v ?? '').trim())
const no = (v: string | undefined) => /^(0|false|no|n|off|disabled|inactive)$/i.test((v ?? '').trim())

/** A New URL on kanerika.com is kept as its path (with its query), as the Old URL is. */
function siteTarget(to: string): string {
  const t = to.trim()
  const m = /^https?:\/\/(www\.)?kanerika\.com(:\d+)?(?=[/?#]|$)/i.exec(t)
  return m ? t.slice(m[0].length) || '/' : t
}

type Columns = Record<string, number>

function headerOf(first: string[]): { format: ImportPlan['format']; cols: Columns } | null {
  const names = first.map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''))
  const cols: Columns = {}
  names.forEach((n, i) => {
    if (!(n in cols)) cols[n] = i
  })
  if ('source' in cols) return { format: 'redirection', cols }
  if ('from' in cols) return { format: 'payload', cols }
  return null
}

/** One file row → a redirect, or why it cannot be one. */
function readRow(cells: string[], format: ImportPlan['format'], cols: Columns): { redirect?: ImportRedirect; from: string; to: string; reason?: string } {
  const get = (...names: string[]) => {
    for (const n of names) if (n in cols) return (cells[cols[n]] ?? '').trim()
    return undefined
  }
  let from: string
  let to: string
  let code: string
  let isPattern = false
  let enabled = true
  let note = ''
  let hits = 0
  if (format === 'plain') {
    from = (cells[0] ?? '').trim()
    to = (cells[1] ?? '').trim()
    code = (cells[2] ?? '').trim() || '301'
  } else if (format === 'redirection') {
    from = get('source') ?? ''
    to = get('target', 'url', 'action_data') ?? ''
    code = get('code', 'action_code') || '301'
    isPattern = yes(get('regex'))
    enabled = !no(get('status', 'enabled'))
    note = get('title') ?? ''
    hits = Number(get('hits', 'last_count')) || 0
    // Redirection's Action: "url" (redirect) or "error" (an error code, e.g. 410). Random / pass-through / do nothing are not supported.
    const action = (get('type', 'action_type') ?? '').toLowerCase()
    if (action && action !== 'url' && action !== 'error') return { from, to, reason: `Action "${action}" is not supported here (only redirects and 410 Gone).` }
    if (action === 'error' && code !== GONE_TYPE) return { from, to, reason: `Error ${code} is not supported here (only 410 Gone).` }
    const match = (get('match', 'match_type') ?? '').toLowerCase()
    if (match && match !== 'url') return { from, to, reason: `Match "${match}" (login, referrer, browser…) is not supported here: only URL matches.` }
  } else {
    from = get('from') ?? ''
    if ((get('to_type', 'to.type') ?? '').toLowerCase() === 'reference')
      return { from, to: '', reason: 'Points at a page by its ID: import this file with the list’s own Import button instead.' }
    to = get('to.url', 'to_url', 'newurl', 'new url', 'to') ?? ''
    code = get('type', 'code') || '301'
    isPattern = yes(get('ispattern', 'is_pattern', 'regex'))
    enabled = !no(get('enabled', 'active', 'status'))
    note = get('note') ?? ''
    hits = Number(get('hits')) || 0
  }
  if (!from) return { from, to, reason: 'No Old URL (source).' }
  if (!CODES.includes(code)) return { from, to, reason: `Code ${code} is not supported (301, 302, 307, 308 or 410).` }
  if (isPattern) {
    try {
      new RegExp(from, 'i')
    } catch (e) {
      return { from, to, reason: `Not a valid regular expression: ${e instanceof Error ? e.message.replace(/^Invalid regular expression: /, '') : String(e)}.` }
    }
  } else from = normaliseFrom(from)
  if (from.length > 2000) return { from: from.slice(0, 80), to, reason: 'Old URL too long.' }
  const gone = code === GONE_TYPE
  if (!gone && !to) return { from, to, reason: 'No New URL (target).' }
  to = gone ? '' : siteTarget(to)
  return { from, to, redirect: { from, isPattern, type: code, to, enabled, note: note.slice(0, 500), hits: Math.max(0, Math.round(hits)) } }
}

/** Existing redirects as the checks need them (from the database). */
export type ExistingRule = RuleForCheck & { from: string }

/**
 * The file, row by row: added, skipped (the Old URL already has a redirect, here or earlier in the
 * file) or an error with its reason. Rows checked as added count for the rows after them (a loop
 * made by two rows of the file is found).
 */
export function planImport(text: string, existing: ExistingRule[]): ImportPlan {
  const lines = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ''))
  if (!lines.length) return { format: 'plain', rows: [] }
  const head = headerOf(lines[0])
  // A header row that is not one of the formats: say so instead of reading it as a redirect.
  if (!head && !/^\s*(\/|\^|https?:)/i.test(lines[0][0] ?? ''))
    return {
      format: 'plain',
      rows: [{ line: 1, from: lines[0].join(', ').slice(0, 120), to: '', status: 'error', reason: 'Columns not recognised. Use the CSV exported by WordPress’s Redirection plugin (source, target, regex, code, …).' }],
    }
  const format = head?.format ?? 'plain'
  const body = head ? lines.slice(1) : lines
  const cols = head?.cols ?? {}

  // Every Old URL in use (regex rules by their exact text, URL rules by key; active or not, as the
  // database keeps one rule per Old URL), and the active URL rules for the clash and loop checks.
  const takenRegex = new Set(existing.filter((r) => r.isPattern).map((r) => r.from))
  const takenUrl = new Map(existing.filter((r) => !r.isPattern).map((r) => [exactKey(normaliseFrom(r.from)), r]))
  const active: RuleForCheck[] = existing.filter((r) => !r.isPattern && r.enabled !== false)

  const rows: ImportRow[] = body.map((cells, i) => {
    const line = i + (head ? 2 : 1)
    const read = readRow(cells, format, cols)
    if (!read.redirect) return { line, from: read.from, to: read.to, status: 'error', reason: read.reason }
    const r = read.redirect
    const base = { line, from: r.from, to: r.to || (r.type === GONE_TYPE ? '410 Gone' : '') }
    if (r.isPattern) {
      if (takenRegex.has(r.from)) return { ...base, status: 'duplicate', reason: 'This regex is already a redirect.' }
      takenRegex.add(r.from)
      return { ...base, status: 'add', redirect: r }
    }
    const key = exactKey(r.from)
    const same = takenUrl.get(key)
    if (same) return { ...base, status: 'duplicate', reason: `Already redirected: "${same.from}" (${same.label ?? `redirect #${same.id}`}).` }
    if (r.enabled) {
      // The saved-redirect checks (lib/redirects/fields.ts).
      const clash = redirectClash(r.from, active)
      if (clash) return { ...base, status: 'duplicate', reason: clash }
      const target = r.type === GONE_TYPE ? null : sitePath(r.to)
      const loop = target === null ? null : redirectLoop(r.from, target, active)
      if (loop) return { ...base, status: 'error', reason: loop }
    }
    const self: ExistingRule = {
      id: 1e12 + line,
      label: `row ${line} of this file`,
      from: r.from,
      type: r.type,
      enabled: r.enabled,
      to: { type: 'custom', url: r.to },
      position: 0,
    }
    takenUrl.set(key, self)
    if (r.enabled) active.push(self)
    return { ...base, status: 'add', redirect: r }
  })
  return { format, rows }
}
