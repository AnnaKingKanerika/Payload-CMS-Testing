import { revalidatePath } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Config, GlobalAfterChangeHook, PayloadRequest, Plugin } from 'payload'

/**
 * Website pages are cached (built once, then served from Vercel's network) and rebuilt when content
 * changes: this plugin clears the whole page cache after a publish, unpublish, edit or delete in any
 * collection or global that can show on the site. Header, footer, menus, templates and settings are
 * on every page, so everything is cleared rather than guessing which pages one change touches.
 *
 * Draft saves (Save Draft, and autosave every few seconds) do not change the website and clear
 * nothing: the admin sends them with ?draft=true. Pages also rebuild on their own every hour
 * (src/app/(frontend)/[...segments]/page.tsx) for changes these hooks cannot see (import scripts,
 * date-based lists such as upcoming webinars).
 */

/** Collections that never show on the website. */
const NOT_ON_SITE = new Set(['form-submissions', 'payload-form-submissions', 'exports', 'imports'])

const isDraftSave = (req: PayloadRequest | undefined) => {
  const draft = (req?.query as Record<string, unknown> | undefined)?.draft
  return draft === 'true' || draft === true
}

export function clearSiteCache() {
  try {
    revalidatePath('/', 'layout')
  } catch {
    // Not running inside Next.js (import scripts): nothing cached to clear; pages rebuild within the hour.
  }
}

const afterChange: CollectionAfterChangeHook = ({ doc, req }) => {
  if (!isDraftSave(req)) clearSiteCache()
  return doc
}
const afterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  clearSiteCache()
  return doc
}
const globalAfterChange: GlobalAfterChangeHook = ({ doc, req }) => {
  if (!isDraftSave(req)) clearSiteCache()
  return doc
}

/** Added last in payload.config.ts plugins, so collections added by other plugins are covered too. */
export const siteCachePlugin: Plugin = (config: Config): Config => ({
  ...config,
  collections: (config.collections ?? []).map((c) =>
    NOT_ON_SITE.has(c.slug)
      ? c
      : {
          ...c,
          hooks: {
            ...c.hooks,
            afterChange: [...(c.hooks?.afterChange ?? []), afterChange],
            afterDelete: [...(c.hooks?.afterDelete ?? []), afterDelete],
          },
        },
  ),
  globals: (config.globals ?? []).map((g) => ({
    ...g,
    hooks: { ...g.hooks, afterChange: [...(g.hooks?.afterChange ?? []), globalAfterChange] },
  })),
})
