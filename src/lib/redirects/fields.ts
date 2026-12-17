import { revalidateTag } from 'next/cache'
import { ValidationError, type CollectionAfterChangeHook, type CollectionAfterDeleteHook, type CollectionBeforeChangeHook, type Field, type FieldHook, type PayloadRequest } from 'payload'
import { text, type TextFieldSingleValidation } from 'payload/shared'

import { exactKey } from './rules'
import { REDIRECTS_TAG } from './tags'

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
function sitePath(to: string | null | undefined): string | null {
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

/**
 * Before a redirect is saved ("URL only" rules; regex rules are only checked for a valid pattern):
 * - no other redirect may have the same Old URL (capitals and the last "/" ignored, as the website matches);
 * - the New URL may not be the Old URL;
 * - following the redirects (custom New URLs pointing at another rule's Old URL) may not come back here.
 * Chains (A → B → C) are fine. Import scripts can skip this with req.context.skipRedirectChecks.
 */
export const checkRedirectBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req, operation }) => {
  if (req.context?.skipRedirectChecks) return data
  const merged = { ...(originalDoc as RedirectData | undefined), ...(data as RedirectData) }
  const to = (data as RedirectData).to ?? (originalDoc as RedirectData | undefined)?.to
  const from = typeof merged.from === 'string' ? merged.from : ''
  if (!from || merged.isPattern) return data
  // Only the note, Pos or code changed: an older rule is not refused for clashes it already had.
  const prev = originalDoc as RedirectData | undefined
  const refId = (r: RedirectData['to']) => {
    const v = r?.reference?.value
    return `${r?.reference?.relationTo ?? ''}:${String(v && typeof v === 'object' ? (v as { id?: unknown }).id : v)}`
  }
  if (operation === 'update' && prev && prev.from === from && !prev.isPattern && prev.to?.type === to?.type && prev.to?.url === to?.url && refId(prev.to) === refId(to))
    return data

  const fail = (message: string): never => {
    throw new ValidationError({ collection: 'redirects', errors: [{ path: 'from', message }], req })
  }
  const start = exactKey(from)
  const selfId = operation === 'update' ? (originalDoc as RedirectData | undefined)?.id : undefined

  const { docs } = await req.payload.find({
    collection: 'redirects',
    where: selfId != null ? { id: { not_equals: selfId } } : undefined,
    select: { from: true, to: true, isPattern: true, position: true },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    req,
  })
  const others = (docs as unknown as (RedirectData & { id: number; position?: number | null })[]).filter((d) => !d.isPattern && typeof d.from === 'string')

  const clash = others.find((d) => exactKey(normaliseFrom(d.from as string)) === start)
  if (clash) fail(`Another redirect already uses this Old URL: "${clash.from}" (redirect #${clash.id}). Capitals and the last "/" do not count. Edit that redirect instead.`)

  const target = await ownTarget(to, req)
  if (target === null) return data
  if (exactKey(target) === start) fail('The New URL is the same address as the Old URL, so this redirect would send visitors in a circle.')

  // Old URL → the rule that starts there (custom New URLs only; a page / post target ends the chain).
  const byKey = new Map<string, { id: number; from: string; to: string | null }>()
  for (const d of [...others].sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0) || a.id - b.id)) {
    const key = exactKey(normaliseFrom(d.from as string))
    if (!byKey.has(key)) byKey.set(key, { id: d.id, from: d.from as string, to: d.to?.type === 'custom' ? sitePath(d.to.url) : null })
  }
  const chain = [from, target]
  const seen = new Set([start])
  let next: string | null = target
  for (let i = 0; next && i < 100; i++) {
    const key = exactKey(next)
    if (key === start) fail(`This would make a redirect loop: ${chain.join(' → ')}. Change the New URL or the other redirect.`)
    if (seen.has(key)) break // a loop among other redirects, not through this one
    seen.add(key)
    const rule = byKey.get(key)
    if (!rule?.to) break
    next = rule.to
    chain.push(`${rule.to} (redirect #${rule.id})`)
  }
  return data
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
        validate: validateFrom,
        hooks: { ...f.hooks, beforeValidate: [...(f.hooks?.beforeValidate ?? []), normaliseFromHook] },
        admin: {
          ...f.admin,
          description:
            'The address people may still use, e.g. /old-page/ (capitals and the last "/" do not matter; a full https://kanerika.com/... link is saved as its path).',
        },
      } as Field
    }
    if ('name' in f && f.name === 'to' && f.type === 'group') return { ...f, label: 'New URL' }
    return f
  }),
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
    // Counted by the website only (/next/redirect-hit); nobody edits it.
    access: { create: () => false, update: () => false },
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
