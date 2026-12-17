import { createServerFeature, LinkFeature } from '@payloadcms/richtext-lexical'
import type { CollectionSlug, FieldHook } from 'payload'
import { APIError } from 'payload'

import { isEditorOrAdmin } from '../access'
import { LINK_REL_OPTIONS } from './linkRel'

/*
 * Payload's link "url" field encodes the whole address (encodeURIComponent) whenever its strict
 * pattern rejects it, and that pattern rejects ordinary links: a port (localhost:3000), a hyphen in
 * the domain (kanerika-website.vercel.app), a dot in the path (file.pdf). The encoded address fails
 * the same check on the next save and is encoded again (%25252F…), and the website prints it as a
 * broken relative link. This hook stores the address as typed and undoes earlier whole-address
 * encoding instead.
 */

/** True when the value looks like a whole address that was passed through encodeURIComponent. */
const wholeEncoded = (v: string) => /^[a-z][a-z\d+.-]*%3A/i.test(v) || /^%2F/i.test(v) || /^%23/i.test(v) || /%25[0-9a-f]{2}/i.test(v)

export function cleanLinkUrl(value: unknown): unknown {
  if (typeof value !== 'string' || !value) return value
  let v = value.trim()
  for (let i = 0; i < 12 && wholeEncoded(v); i++) {
    try {
      const d = decodeURIComponent(v)
      if (d === v) break
      v = d
    } catch {
      break
    }
  }
  // Payload's own validation refuses spaces; keep the link valid instead of breaking it.
  return v.replace(/ /g, '%20')
}

const urlHook: FieldHook = ({ value }) => cleanLinkUrl(value)

/**
 * LinkFeature with Payload's default fields, minus the encoding hook on "url", plus "Link relationship"
 * (nofollow / sponsored / ugc, as WordPress offered) so SEO link attributes survive in the CMS.
 */
/**
 * Collections an internal link can point to: the website's public content only (not users, media,
 * forms, templates or settings, which have no page of their own).
 */
export const LINKABLE_COLLECTIONS: CollectionSlug[] = ['pages', 'posts', 'case-studies', 'webinars', 'checklists', 'data-sheets', 'pillar-pages'] as CollectionSlug[]

export const SafeLinkFeature = () =>
  LinkFeature({
    enabledCollections: LINKABLE_COLLECTIONS,
    fields: ({ defaultFields }) => [
      ...defaultFields.map((f) =>
        f.type === 'text' && f.name === 'url' ? { ...f, hooks: { ...f.hooks, beforeChange: [urlHook] } } : f,
      ),
      {
        name: 'rel',
        type: 'select',
        label: 'Link relationship (SEO)',
        hasMany: true,
        options: LINK_REL_OPTIONS.map((o) => ({ ...o })),
        admin: { description: 'Leave empty for a normal (followed) link.' },
      },
    ],
  })

/*
 * Scripts in content: the Custom HTML block's "Allow scripts" box and the HTML of an Elementor layout
 * widget run as written on the website, so only administrators and editors may add or change them.
 * Payload's field access (set on those fields) is not run inside rich text blocks on save, so this
 * editor hook checks the whole rich text value instead: for other signed-in users, every scripted
 * Custom HTML block and every Elementor widget HTML must already be in the saved document (same
 * HTML, anywhere in it: moving or duplicating a block is fine). Anything new or changed is refused
 * with a message; nothing is removed silently. Scripts (no user) and editors are not checked.
 */

type JsonNode = Record<string, unknown>

/** Signatures of the protected values in a rich text value or a whole document (any depth). */
function protectedValues(value: unknown, out = new Set<string>(), depth = 0): Set<string> {
  if (!value || typeof value !== 'object' || depth > 200) return out
  if (Array.isArray(value)) {
    for (const v of value) protectedValues(v, out, depth + 1)
    return out
  }
  const node = value as JsonNode
  const fields = node.type === 'block' && node.fields && typeof node.fields === 'object' ? (node.fields as JsonNode) : null
  if (fields) {
    if (fields.blockType === 'customHtml' && fields.allowScripts === true) out.add(`customHtml:${String(fields.html ?? '')}`)
    if (fields.blockType === 'elWidget' && typeof fields.html === 'string' && fields.html.trim()) out.add(`elWidget:${fields.html}`)
  }
  for (const v of Object.values(node)) if (v && typeof v === 'object') protectedValues(v, out, depth + 1)
  return out
}

export const ScriptGuardFeature = createServerFeature({
  key: 'scriptGuard',
  feature: {
    hooks: {
      beforeChange: [
        ({ docWithLocales, originalDoc, previousValue, req, value }) => {
          if (!req.user || isEditorOrAdmin(req.user) || !value) return value
          const next = protectedValues(value)
          if (!next.size) return value
          // Allowed: what the saved document (or the document being duplicated) already has.
          const before = protectedValues(previousValue)
          protectedValues(originalDoc, before)
          protectedValues(docWithLocales, before)
          const added = [...next].filter((sig) => !before.has(sig))
          if (!added.length) return value
          const custom = added.some((sig) => sig.startsWith('customHtml:'))
          const elementor = added.some((sig) => sig.startsWith('elWidget:'))
          const what = [custom ? 'Custom HTML with "Allow scripts" on' : '', elementor ? 'the HTML of an Elementor layout widget' : '']
            .filter(Boolean)
            .join(' and ')
          throw new APIError(
            `Only administrators and editors can add or change ${what}. Undo that change (or turn "Allow scripts" off), or ask an editor to make it.`,
            403,
            null,
            true,
          )
        },
      ],
    },
  },
})

/** Swaps Payload's default link feature for SafeLinkFeature in a feature list, and adds ScriptGuardFeature. */
export const withSafeLinks = <T extends { key: string }>(features: T[]): T[] => [
  ...features.map((f) => (f.key === 'link' ? (SafeLinkFeature() as unknown as T) : f)),
  ScriptGuardFeature() as unknown as T,
]
