import { LinkFeature } from '@payloadcms/richtext-lexical'
import type { FieldHook } from 'payload'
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
export const SafeLinkFeature = () =>
  LinkFeature({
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

/** Swaps Payload's default link feature for SafeLinkFeature in a feature list. */
export const withSafeLinks = <T extends { key: string }>(features: T[]): T[] =>
  features.map((f) => (f.key === 'link' ? (SafeLinkFeature() as unknown as T) : f))
