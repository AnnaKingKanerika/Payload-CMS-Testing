import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Field, FieldHook } from 'payload'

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

/**
 * Redirects (Plugins → Redirects): "Old URL" / "New URL" wording, the computed "New URL" column, the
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
        admin: { ...f.admin, description: 'The address people may still use, e.g. /old-page/ (capitals and the last "/" do not matter).' },
      }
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
