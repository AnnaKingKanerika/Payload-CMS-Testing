import { revalidateTag } from 'next/cache'
import { ValidationError, type CollectionAfterChangeHook, type CollectionAfterDeleteHook, type CollectionBeforeChangeHook, type Field, type FieldHook, type PayloadRequest } from 'payload'
import { text, type TextFieldSingleValidation } from 'payload/shared'

import { exactKey } from './rules'
import { REDIRECTS_TAG, RESET_HITS_HEADER } from './tags'

/**
 * Clears the proxy's redirect rule set (/next/redirect-rules), so the change is live within the
 * proxy's 30-second memory. Outside a Next.js request (import scripts) there is no cache to clear.
 */
export const clearRedirectCache = () => {
  try {
    revalidateTag(REDIRECTS_TAG, 'max')
  } catch {
    // not running inside Next.js
  }
}
export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc }) => {
  clearRedirectCache()
  return doc
}
export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  clearRedirectCache()
  return doc
}

/** Hosts of this website: a URL on one of them is a path here ("https://kanerika.com/x/" = "/x/"). */
const isSiteHost = (host: string) => {
  const h = host.toLowerCase().replace(/^www\./, '')
  if (h === 'kanerika.com' || h === 'localhost' || h === '127.0.0.1') return true
  return [process.env.NEXT_PUBLIC_SERVER_URL, process.env.NEXT_PUBLIC_SITE_URL, process.env.SITE_URL].some((u) => {
    try {
      return Boolean(u) && new URL(u as string).hostname.toLowerCase().replace(/^www\./, '') === h
    } catch {
      return false
    }
  })
}

/**
 * An Old URL as typed ("https://www.kanerika.com/old-page/", "kanerika.com/old", "old-page/") → a
 * path ("/old-page/"). Only for "URL only" rules: a regex is kept as typed.
 */
export function normaliseFrom(value: string): string {
  let v = value.trim()
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '') // scheme + host
  v = v.replace(/^\/\/[^/?#]*/, '') // //host/path
  v = v.replace(/^(www\.)?kanerika\.com(:\d+)?(?=[/?#]|$)/i, '').replace(/^localhost(:\d+)?(?=[/?#]|$)/i, '')
  return v.startsWith('/') ? v : `/${v}`
}

/** A redirect target as a path on this website, or null (another website, mailto:, empty). */
export function sitePath(to: string | null | undefined): string | null {
  const t = (to ?? '').trim()
  if (!t) return null
  if (/^https?:\/\//i.test(t)) {
    try {
      const u = new URL(t)
      return isSiteHost(u.hostname) ? u.pathname : null
    } catch {
      return null
    }
  }
  return t.startsWith('/') && !t.startsWith('//') ? t : null
}

/** Old URL: a regex must compile (the website ignores a broken one, so nobody would notice). */
export const validateFrom: TextFieldSingleValidation = (value, args) => {
  if ((args.siblingData as { isPattern?: boolean } | undefined)?.isPattern && typeof value === 'string' && value.trim()) {
    try {
      new RegExp(value, 'i')
    } catch (e) {
      return `This is not a valid regular expression: ${e instanceof Error ? e.message.replace(/^Invalid regular expression: /, '') : String(e)}. Fix it, or untick "Regex" to match this one URL.`
    }
  }
  return text(value, args)
}

/** Old URL as typed → a path on this website (URL-only rules). */
const normaliseFromHook: FieldHook = ({ value, siblingData, originalDoc }) => {
  if (typeof value !== 'string' || !value.trim()) return value
  const isPattern = (siblingData as { isPattern?: boolean } | undefined)?.isPattern ?? (originalDoc as { isPattern?: boolean } | undefined)?.isPattern
  return isPattern ? value.trim() : normaliseFrom(value)
}

type RedirectData = {
  id?: number
  from?: string | null
  isPattern?: boolean | null
  /** "301", "302", "307", "308" or "410" (Gone: no New URL). */
  type?: string | null
  /** "Active" switch; false = kept but not applied (and ignored by these checks). */
  enabled?: boolean | null
  to?: { type?: string | null; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | null
}

/** The target of the redirect being saved, as a path here (a page / post: its public URL). */
async function ownTarget(to: RedirectData['to'], req: PayloadRequest): Promise<string | null> {
  if (to?.type !== 'reference') return sitePath(to?.url)
  const ref = to.reference
  if (!ref?.relationTo || ref.value == null) return null
  try {
    const [{ getLinker }, { docPath }] = await Promise.all([import('../site/data'), import('../site/routes')])
    const doc =
      typeof ref.value === 'object'
        ? ref.value
        : await req.payload.findByID({ collection: ref.relationTo as 'posts', id: ref.value as number, depth: 1, overrideAccess: true, req })
    return sitePath(docPath(await getLinker(), ref.relationTo, doc as never))
  } catch {
    return null
  }
}

/** 410 (Gone): the website answers "Gone" for the Old URL; there is no New URL. */
export const GONE_TYPE = '410'
/** A rule is applied unless its "Active" box is unticked (rows from before the switch count as active). */
const isActive = (d: { enabled?: boolean | null } | undefined) => d?.enabled !== false

/**
 * Before a redirect is saved ("URL only" rules; regex rules are only checked for a valid pattern):
 * - no other active redirect may have the same Old URL (capitals and the last "/" ignored, as the website matches);
 * - the New URL may not be the Old URL;
 * - following the active redirects (custom New URLs pointing at another rule's Old URL) may not come back here.
 * Chains (A → B → C) are fine. An inactive rule is not checked (it is checked when switched on); a 410
 * rule has no New URL, so only the Old URL clash applies. Import scripts can skip this with
 * req.context.skipRedirectChecks.
 */
export const checkRedirectBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req, operation }) => {
  if (req.context?.skipRedirectChecks) return data
  const merged = { ...(originalDoc as RedirectData | undefined), ...(data as RedirectData) }
  const to = (data as RedirectData).to ?? (originalDoc as RedirectData | undefined)?.to
  const from = typeof merged.from === 'string' ? merged.from : ''
  if (!from || merged.isPattern || !isActive(merged)) return data
  const gone = merged.type === GONE_TYPE
  // Only the note, Pos or code changed: an older rule is not refused for clashes it already had.
  // Switching a rule on, or between 410 and a redirect, is checked again.
  const prev = originalDoc as RedirectData | undefined
  const refId = (r: RedirectData['to']) => {
    const v = r?.reference?.value
    return `${r?.reference?.relationTo ?? ''}:${String(v && typeof v === 'object' ? (v as { id?: unknown }).id : v)}`
  }
  if (
    operation === 'update' &&
    prev &&
    isActive(prev) &&
    (prev.type === GONE_TYPE) === gone &&
    prev.from === from &&
    !prev.isPattern &&
    prev.to?.type === to?.type &&
    prev.to?.url === to?.url &&
    refId(prev.to) === refId(to)
  )
    return data

  const fail = (message: string): never => {
    throw new ValidationError({ collection: 'redirects', errors: [{ path: 'from', message }], req })
  }
  const selfId = operation === 'update' ? (originalDoc as RedirectData | undefined)?.id : undefined

  const { docs } = await req.payload.find({
    collection: 'redirects',
    where: selfId != null ? { id: { not_equals: selfId } } : undefined,
    select: { from: true, to: true, isPattern: true, position: true, type: true, enabled: true },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    req,
  })
  // Inactive rules are not applied, so they neither clash nor make loops.
  const others = (docs as unknown as (RedirectData & { id: number; position?: number | null })[]).filter(
    (d) => !d.isPattern && isActive(d) && typeof d.from === 'string',
  )

  const clash = redirectClash(from, others)
  if (clash) fail(clash)

  // 410 (Gone): no New URL, so no circle or loop.
  if (gone) return data
  const target = await ownTarget(to, req)
  if (target === null) return data
  const loop = redirectLoop(from, target, others)
  if (loop) fail(loop)
  return data
}

/** An active "URL only" rule, as the clash and loop checks see it. */
export type RuleForCheck = RedirectData & { id: number | string; position?: number | null; /** How messages name it (default "redirect #id"). */ label?: string }

const ruleName = (r: RuleForCheck) => r.label ?? `redirect #${r.id}`

/** Another active rule with the same Old URL (capitals and the last "/" ignored): why it is refused, or null. */
export function redirectClash(from: string, others: RuleForCheck[]): string | null {
  const start = exactKey(from)
  const clash = others.find((d) => typeof d.from === 'string' && exactKey(normaliseFrom(d.from)) === start)
  return clash
    ? `Another redirect already uses this Old URL: "${clash.from}" (${ruleName(clash)}). Capitals and the last "/" do not count. Edit that redirect instead.`
    : null
}

/**
 * A New URL (a path here) that is the Old URL itself, or that leads back to it by following the other
 * active rules (custom New URLs only; a page / post target or a 410 ends the chain): why it is refused, or null.
 */
export function redirectLoop(from: string, target: string, others: RuleForCheck[]): string | null {
  const start = exactKey(from)
  if (exactKey(target) === start) return 'The New URL is the same address as the Old URL, so this redirect would send visitors in a circle.'
  // Old URL → the rule that starts there.
  const byKey = new Map<string, { name: string; to: string | null }>()
  const ordered = [...others].sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0) || (Number(a.id) || 0) - (Number(b.id) || 0))
  for (const d of ordered) {
    if (typeof d.from !== 'string') continue
    const key = exactKey(normaliseFrom(d.from))
    if (!byKey.has(key)) byKey.set(key, { name: ruleName(d), to: d.type !== GONE_TYPE && d.to?.type === 'custom' ? sitePath(d.to.url) : null })
  }
  const chain = [from, target]
  const seen = new Set([start])
  let next: string | null = target
  for (let i = 0; next && i < 100; i++) {
    const key = exactKey(next)
    if (key === start) return `This would make a redirect loop: ${chain.join(' → ')}. Change the New URL or the other redirect.`
    if (seen.has(key)) break // a loop among other redirects, not through this one
    seen.add(key)
    const rule = byKey.get(key)
    if (!rule?.to) break
    next = rule.to
    chain.push(`${rule.to} (${rule.name})`)
  }
  return null
}

/**
 * Redirects (Tools → Redirects): "Old URL" / "New URL" wording, the computed "New URL" column, the
 * URL summary box and the help popup. Used by the Redirects plugin config in payload.config.ts.
 */

/** The address a redirect sends to: its custom URL, or the public URL of the page / post it points at. */
const newUrlAfterRead: FieldHook = async ({ siblingData, req }) => {
  const to = siblingData?.to as { type?: string; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | undefined
  if (!to) return null
  if (to.type !== 'reference') return to.url || null
  const ref = to.reference
  if (!ref?.relationTo || ref.value == null) return null
  try {
    // Loaded at run time: the site's data helpers import the Payload config themselves.
    const [{ getLinker }, { docPath }] = await Promise.all([import('../site/data'), import('../site/routes')])
    const doc =
      typeof ref.value === 'object'
        ? ref.value
        : await req.payload.findByID({ collection: ref.relationTo as 'posts', id: ref.value as number, depth: 1, overrideAccess: true, req })
    return docPath(await getLinker(), ref.relationTo, doc as never)
  } catch {
    return null
  }
}

/**
 * A new redirect's field filled from the create screen's address (?from=…&note=…), used by the 404
 * Log's "Create redirect". The admin request carries the address's query (req.query).
 */
export const queryDefault =
  (key: string, max: number) =>
  ({ req }: { req?: { query?: Record<string, unknown> } }): string | undefined => {
    const v = req?.query?.[key]
    return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined
  }

/** Plugin fields with clearer labels, plus the summary box and the computed New URL. */
export const redirectFields = ({ defaultFields }: { defaultFields: Field[] }): Field[] => [
  // Top of the edit screen: "Old URL … / New URL …" and the "How to use redirects" button.
  {
    name: 'urlSummary',
    type: 'ui',
    admin: { components: { Field: '/components/admin/RedirectSummary#RedirectSummary' } },
  },
  ...defaultFields.map((f): Field => {
    if ('name' in f && f.name === 'from' && f.type === 'text') {
      return {
        ...f,
        label: 'Old URL',
        // Tools → 404 Log → Create redirect opens /redirects/create?from=/old-page/.
        defaultValue: queryDefault('from', 500),
        validate: validateFrom,
        hooks: { ...f.hooks, beforeValidate: [...(f.hooks?.beforeValidate ?? []), normaliseFromHook] },
        admin: {
          ...f.admin,
          description:
            'The address people may still use, e.g. /old-page/ (capitals and the last "/" do not matter; a full https://kanerika.com/... link is saved as its path).',
        },
      } as Field
    }
    if ('name' in f && f.name === 'to' && f.type === 'group') {
      // 410 (Gone) has no New URL: hidden, and (hidden = not validated) not required.
      // Payload still validates the group's own required fields, so those skip 410 rules too.
      const notForGone = (sub: Field): Field => {
        if (!('name' in sub) || !('required' in sub) || !sub.required) return sub
        const original = 'validate' in sub ? (sub.validate as ((v: unknown, o: unknown) => unknown) | undefined) : undefined
        return {
          ...sub,
          required: false,
          validate: (value: unknown, options: { data?: { type?: string } }) => {
            if (options?.data?.type === GONE_TYPE) return true
            if (value === undefined || value === null || value === '') {
              // Same rule as before: required when this kind of New URL is the one chosen.
              const shown = sub.admin?.condition ? sub.admin.condition(options.data as never, (options as { siblingData?: never }).siblingData as never, {} as never) : true
              if (shown) return 'This field is required.'
            }
            return original ? original(value, options) : true
          },
        } as Field
      }
      return {
        ...f,
        label: 'New URL',
        fields: f.fields.map(notForGone),
        admin: { ...f.admin, condition: (data) => data?.type !== GONE_TYPE },
      } as Field
    }
    if ('name' in f && f.name === 'type' && f.type === 'select') {
      return {
        ...f,
        admin: {
          ...f.admin,
          description: '301 / 308: moved for good. 302 / 307: moved for now (307 and 308 also keep a form POST as a POST). 410: removed on purpose; no New URL, visitors get "Gone".',
        },
      } as Field
    }
    return f
  }),
  {
    // WordPress Redirection's on/off switch: an inactive rule is kept but the website ignores it.
    name: 'enabled',
    label: 'Active',
    type: 'checkbox',
    defaultValue: true,
    admin: {
      position: 'sidebar',
      description: 'Untick to switch this redirect off without deleting it. The website ignores inactive redirects.',
    },
  },
  {
    // WordPress Redirection's "Pos": which rule wins when several match. Lower first; same Pos: older first.
    name: 'position',
    label: 'Pos',
    type: 'number',
    defaultValue: 0,
    admin: {
      position: 'sidebar',
      step: 1,
      description: 'Order when several rules match the same URL: lower is checked first, the first match wins. Same Pos: the older rule wins.',
    },
  },
  {
    name: 'hits',
    label: 'Hits',
    type: 'number',
    defaultValue: 0,
    // Counted by the website only (/next/redirect-hit); nobody edits it, except the list's "Reset hits"
    // (RedirectsList: PATCH { hits: 0 } with the RESET_HITS_HEADER), so a normal save never resets it.
    access: { create: () => false, update: ({ req, siblingData }) => siblingData?.hits === 0 && req.headers?.get(RESET_HITS_HEADER) === '1' },
    admin: { position: 'sidebar', readOnly: true, description: 'Times the website served this redirect (browsers that cached a 301 are not counted again).' },
  },
  {
    name: 'lastAccess',
    label: 'Last Access',
    type: 'date',
    access: { create: () => false, update: () => false },
    admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime', displayFormat: 'MMMM d, yyyy h:mm a' } },
  },
  {
    name: 'newUrl',
    label: 'New URL',
    type: 'text',
    virtual: true,
    admin: { hidden: true },
    hooks: { afterRead: [newUrlAfterRead] },
  },
]
