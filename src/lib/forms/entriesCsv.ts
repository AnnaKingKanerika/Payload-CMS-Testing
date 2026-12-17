/**
 * Payload Form → Submissions as a CSV file (src/app/(frontend)/next/form-entries-csv): one row per
 * entry, one column per question of the form, then date, status, page title and page URL.
 * Opens straight in Excel: UTF-8 with a BOM (so accents and ’ show right), CRLF line ends, every cell
 * quoted when needed.
 */

export type CsvEntry = {
  createdAt?: string | null
  status?: string | null
  page?: string | null
  pageUrl?: string | null
  formName?: string | null
  submissionData?: { field?: string | null; value?: unknown }[] | null
}

/** A question of a form: its Field ID (answers are saved under it) and the label visitors see. */
export type CsvQuestion = { id: string; label: string }

/** Answers added by the site to every entry: they have columns of their own (page title, page URL, date). */
const SITE_ANSWERS = new Set(['page_title', 'page_url', 'submitted_at'])

/**
 * One CSV cell. A value starting with = + - @ (or a tab / return) is prefixed with ' so Excel shows it
 * as text and never runs it as a formula (CSV injection). Quoted when it holds a comma, quote or line break.
 */
export function csvCell(value: unknown): string {
  let s = value == null ? '' : typeof value === 'string' ? value : typeof value === 'object' ? JSON.stringify(value) : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const csvLine = (cells: unknown[]) => cells.map(csvCell).join(',')

/**
 * The CSV text. Columns: the questions given (a form's fields, in their order), then any other answer
 * found in the entries (older versions of the form, or several forms), each once.
 */
export function entriesToCsv(entries: CsvEntry[], questions: CsvQuestion[], opts: { withFormName?: boolean; tzOffset?: number } = {}): string {
  const columns: CsvQuestion[] = questions.filter((q) => !SITE_ANSWERS.has(q.id))
  const known = new Set(columns.map((q) => q.id))
  for (const e of entries)
    for (const a of e.submissionData ?? []) {
      const id = a?.field
      if (id && !known.has(id) && !SITE_ANSWERS.has(id)) {
        known.add(id)
        columns.push({ id, label: id })
      }
    }

  const head = [...(opts.withFormName ? ['Form'] : []), ...columns.map((c) => c.label || c.id), 'Date', 'Status', 'Page title', 'Page URL']
  const rows = entries.map((e) => {
    const answers = new Map<string, unknown>()
    for (const a of e.submissionData ?? []) if (a?.field && !answers.has(a.field)) answers.set(a.field, a.value)
    return [
      ...(opts.withFormName ? [e.formName ?? ''] : []),
      ...columns.map((c) => answers.get(c.id) ?? ''),
      e.createdAt ? csvDate(e.createdAt, opts.tzOffset ?? 0) : '',
      e.status ?? 'new',
      e.page ?? answers.get('page_title') ?? '',
      e.pageUrl ?? answers.get('page_url') ?? '',
    ]
  })
  return `\uFEFF${[csvLine(head), ...rows.map(csvLine)].join('\r\n')}\r\n`
}

/**
 * "2026-12-17 14:05:09", which Excel reads as a date and time, in the exporting user's time zone
 * (tzOffset: the browser's getTimezoneOffset(), minutes behind UTC).
 */
function csvDate(iso: string, tzOffset: number): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : new Date(d.getTime() - tzOffset * 60_000).toISOString().slice(0, 19).replace('T', ' ')
}

/** A form's questions from its Form Builder fields (no spam trap or text block: they hold no answer). */
export function formQuestions(fields: unknown): CsvQuestion[] {
  if (!Array.isArray(fields)) return []
  return fields.flatMap((f) => {
    const field = f as { name?: string | null; label?: string | null; blockType?: string }
    if (!field?.name || field.blockType === 'honeypot' || field.blockType === 'message') return []
    return [{ id: field.name, label: field.label?.trim() || field.name }]
  })
}
