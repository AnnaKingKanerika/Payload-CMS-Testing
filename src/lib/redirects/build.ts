import type { Payload } from 'payload'

import { getLinker } from '../site/data'
import { docPath } from '../site/routes'
import { byPosition, exactKey, GONE, toRedirectCode, type RedirectRule, type RedirectRuleSet } from './rules'

export { REDIRECTS_TAG } from './tags'

type Doc = {
  id: number
  from: string
  to?: { type?: string | null; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | null
  type?: string | null
  isPattern?: boolean | null
  position?: number | null
  /** "Active" switch: false = the rule is kept but not applied. Missing (older rows) = active. */
  enabled?: boolean | null
}

/**
 * Every active redirect as a rule set for the proxy: targets resolved (a page / post becomes its public
 * URL), exact rules keyed by normalised source (lower Pos wins a shared source), regex rules in Pos
 * order. Inactive rules (enabled = false) are left out; 410 (Gone) rules need no target.
 */
export async function buildRuleSet(payload: Payload): Promise<RedirectRuleSet> {
  const { docs } = await payload.find({ collection: 'redirects', depth: 1, limit: 0, pagination: false, overrideAccess: true })
  const linker = await getLinker()
  const rules = (docs as unknown as Doc[]).flatMap((d) => {
    if (d.enabled === false || !d.from) return []
    const code = toRedirectCode(d.type)
    let to: string | null = null
    if (code === GONE) to = ''
    else if (d.to?.type === 'reference') {
      const ref = d.to.reference
      if (ref?.relationTo && ref.value && typeof ref.value === 'object') {
        try {
          to = docPath(linker, ref.relationTo, ref.value as never)
        } catch {
          to = null
        }
      }
    } else to = d.to?.url?.trim() || null
    if (to === null || (!to && code !== GONE)) return []
    const rule: RedirectRule & { from: string; isPattern: boolean } = {
      id: d.id,
      to,
      code,
      pos: Number(d.position) || 0,
      from: d.from,
      isPattern: Boolean(d.isPattern),
    }
    return [rule]
  })
  rules.sort(byPosition)

  const exact: RedirectRuleSet['exact'] = {}
  const regex: RedirectRuleSet['regex'] = []
  for (const { from, isPattern, ...rule } of rules) {
    if (isPattern) regex.push({ ...rule, pattern: from })
    else {
      const key = exactKey(from)
      if (!exact[key]) exact[key] = rule // sorted: the first one has the lowest Pos
    }
  }
  return { exact, regex, builtAt: new Date().toISOString() }
}
