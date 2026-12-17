/**
 * Variables in a form's Admin / Customer emails (All Forms → Admin, Customer):
 *   {{field_id}}   one answer, by its Field ID (e.g. {{name}}, {{email}})
 *   {{all_fields}} every answer, one "Label: value" per line
 *   {{page_title}} {{page_url}} {{form_title}} {{date}} {{time}} {{submitted_at}}
 * Unknown variables become empty. In HTML, values are escaped and line breaks become <br>.
 */

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export type EmailVars = {
  answers: Record<string, string>
  /** Every answer as [label, value], in form order (what {{all_fields}} lists). */
  rows: [string, string][]
  page_title: string
  page_url: string
  form_title: string
  date: string
  time: string
}

const valueOf = (vars: EmailVars, key: string): string | [string, string][] => {
  if (key === 'all_fields') return vars.rows
  if (key === 'submitted_at') return `${vars.date} ${vars.time}`
  if (key in vars.answers) return vars.answers[key]
  const fixed = (vars as unknown as Record<string, unknown>)[key]
  return typeof fixed === 'string' ? fixed : ''
}

/** Plain text with the variables filled in. */
export function fillText(template: string, vars: EmailVars): string {
  return template.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, key: string) => {
    const v = valueOf(vars, key)
    return Array.isArray(v) ? v.map(([k, x]) => `${k}: ${x}`).join('\n') : v
  })
}

/** One "Label: value" line in HTML, with links for emails and addresses. */
export const htmlLine = (k: string, v: string) => {
  const value = /^https?:\/\//.test(v)
    ? `<a href="${esc(v)}">${esc(v)}</a>`
    : /mail/i.test(k) && /^\S+@\S+$/.test(v)
      ? `<a href="mailto:${esc(v)}">${esc(v)}</a>`
      : esc(v).replace(/\n/g, '<br>')
  return `${esc(k)}: ${value}<br>`
}

/** HTML with the variables filled in (values escaped, line breaks kept). */
export function fillHtml(template: string, vars: EmailVars): string {
  const parts = template.split(/(\{\{\s*[\w-]+\s*\}\})/g)
  return parts
    .map((part) => {
      const m = part.match(/^\{\{\s*([\w-]+)\s*\}\}$/)
      if (!m) return esc(part).replace(/\n/g, '<br>')
      const v = valueOf(vars, m[1])
      return Array.isArray(v) ? v.map(([k, x]) => htmlLine(k, x)).join('') : esc(v).replace(/\n/g, '<br>')
    })
    .join('')
}

/** "a@x.com, {{email}}" → filled, split and checked addresses. */
export function addressList(template: string | null | undefined, vars: EmailVars): string[] {
  if (!template?.trim()) return []
  return fillText(template, vars)
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
}
