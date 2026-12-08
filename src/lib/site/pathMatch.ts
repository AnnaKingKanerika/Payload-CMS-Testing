/** Page address rules used by Custom Code and schema conditions: "/a/b/" exact, "/services/*" anything under. */

const withSlash = (p: string) => (p.endsWith('/') ? p : `${p}/`)

export const pathMatches = (path: string, rule: string): boolean => {
  const r = rule.trim()
  if (!r) return false
  if (r.includes('*')) {
    const re = new RegExp(`^${r.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`)
    return re.test(path) || re.test(withSlash(path))
  }
  return withSlash(path) === withSlash(r)
}

/** One address per line, blank lines ignored. */
export const pathLines = (text: string | null | undefined): string[] =>
  String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
