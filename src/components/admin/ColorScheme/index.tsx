import type { ServerProps } from 'payload'

import React from 'react'

import {
  COLOR_SCHEME_PREF_KEY,
  COLOR_SCHEME_STYLE_ID,
  colorSchemeCSS,
  DEFAULT_COLOR_SCHEME,
} from '../../../lib/admin/colorSchemes'

/**
 * Renders the logged-in user's colour scheme as CSS variables with the page,
 * so the admin bar and sidebar have the right colours from the first paint.
 */
export async function ColorScheme({ payload, user }: ServerProps) {
  let scheme: unknown = DEFAULT_COLOR_SCHEME
  if (payload && user) {
    try {
      const { docs } = await payload.find({
        collection: 'payload-preferences',
        depth: 0,
        limit: 1,
        pagination: false,
        where: {
          and: [
            { key: { equals: COLOR_SCHEME_PREF_KEY } },
            { 'user.relationTo': { equals: user.collection } },
            { 'user.value': { equals: user.id } },
          ],
        },
      })
      if (docs[0]?.value) scheme = docs[0].value
    } catch {
      // Cosmetic only: fall back to the default scheme.
    }
  }
  return <style dangerouslySetInnerHTML={{ __html: colorSchemeCSS(scheme) }} id={COLOR_SCHEME_STYLE_ID} />
}
