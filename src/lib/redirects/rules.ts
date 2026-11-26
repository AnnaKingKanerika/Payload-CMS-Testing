/**
 * Redirect matching, shared by the proxy (src/proxy.ts) and the rules route. No Payload or database
 * imports: the proxy loads the rule set as JSON from /next/redirect-rules.
 *
 * Order (WordPress Redirection): 1. exact rules, by path (lower Pos wins when two share a source);
 * 2. regex rules in ascending Pos (then oldest first). First match wins.
 */

export type RedirectRule = {
  id: number
  /** Target: a path, a full URL, or (regex) a template with $1, $2… */
  to: string
  code: 301 | 302
  pos: number
}

export type RedirectRuleSet = {
  /** Exact rules by normalised source (see exactKey). */
  exact: Record<string, RedirectRule>
  /** Regex rules, already in matching order. */
  regex: (RedirectRule & { pattern: string })[]
  builtAt: string
}

/** Exact-match key: decoded, lower case, no query string, no trailing slash (the site's URL rules). */
export function exactKey(path: string): string {
  let p = path.split(/[?#]/)[0] || '/'
  try {
    p = decodeURIComponent(p)
  } catch {}
  p = p.toLowerCase().replace(/\/{2,}/g, '/')
  if (!p.startsWith('/')) p = `/${p}`
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

/** Rule order: lower Pos first, then the older rule (lower id = created first). */
export const byPosition = (a: { pos: number; id: number }, b: { pos: number; id: number }) => a.pos - b.pos || a.id - b.id

type Compiled = { set: RedirectRuleSet; regex: { rule: RedirectRule; re: RegExp }[] }
let compiledFor: RedirectRuleSet | null = null
let compiled: Compiled | null = null

function compile(set: RedirectRuleSet): Compiled {
  if (compiledFor === set && compiled) return compiled
  const regex = set.regex.flatMap((r) => {
    try {
      return [{ rule: r, re: new RegExp(r.pattern, 'i') }]
    } catch {
      return [] // an invalid pattern never breaks the site
    }
  })
  compiledFor = set
  compiled = { set, regex }
  return compiled
}

/**
 * The redirect for a request path, or null. `search` (e.g. "?utm_source=x") is passed on when the
 * target has no query string of its own. A rule pointing at the same address is ignored (no loops).
 */
export function matchRedirect(set: RedirectRuleSet, pathname: string, search = ''): { id: number; to: string; code: 301 | 302 } | null {
  const key = exactKey(pathname)
  const withQuery = (to: string) => (search && !to.includes('?') ? `${to}${search}` : to)
  const loops = (to: string) => !/^https?:\/\//i.test(to) && exactKey(to) === key

  const exact = set.exact[key]
  if (exact && !loops(exact.to)) return { id: exact.id, to: withQuery(exact.to), code: exact.code }

  let decoded = pathname
  try {
    decoded = decodeURIComponent(pathname)
  } catch {}
  const subjects = decoded.endsWith('/') ? [decoded, decoded.replace(/\/+$/, '') || '/'] : [decoded, `${decoded}/`]
  for (const { rule, re } of compile(set).regex) {
    const subject = subjects.find((s) => re.test(s))
    if (subject === undefined) continue
    // "$1/" after a capture that already ends in "/" would give "//": one slash (not after "https:").
    const to = subject.replace(re, rule.to).replace(/([^:/])\/{2,}/g, '$1/')
    if (to && !loops(to)) return { id: rule.id, to: withQuery(to), code: rule.code }
  }
  return null
}
