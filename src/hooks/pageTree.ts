import { sql } from '@payloadcms/db-postgres'
import { APIError } from 'payload'
import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  FilterOptions,
  PayloadRequest,
  Validate,
} from 'payload'

import { ensureRedirect } from '../lib/admin/autoRedirect'

/**
 * Page hierarchy rules (WordPress "Page Attributes" behaviour):
 *  - a page cannot be its own parent, nor the child of one of its own sub-pages (no loops);
 *  - when a page's live address changes (new slug or parent), every sub-page's address follows,
 *    and each live sub-page gets a 301 from its old address.
 */

const relId = (v: unknown): number | string | null => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return (v as { id?: number | string }).id ?? null
  return v as number | string
}

/** Parent Page picker: every page except this one. */
export const parentFilterOptions: FilterOptions = ({ id }) => (id ? { id: { not_equals: id } } : true)

/** Parent Page: refuses this page itself and any of its sub-pages (that would make a loop). */
export const validateParent: Validate = async (value, { id, req }) => {
  const parentId = relId(value)
  if (parentId === null || id === undefined || id === null) return true
  if (String(parentId) === String(id)) return 'A page cannot be its own parent.'
  let current: number | string | null = parentId
  const seen = new Set<string>()
  try {
    // Walk up from the chosen parent; meeting this page means the parent is one of its sub-pages.
    while (current !== null && !seen.has(String(current)) && seen.size < 50) {
      seen.add(String(current))
      const doc = (await req.payload.findByID({
        collection: 'pages',
        id: current,
        depth: 0,
        draft: true,
        trash: true,
        disableErrors: true,
        overrideAccess: true,
        select: { parent: true },
        req,
      })) as { parent?: unknown } | null
      current = relId(doc?.parent)
      if (current !== null && String(current) === String(id)) return 'This page is a sub-page of the page you are editing. Pick another parent.'
    }
  } catch {
    // Could not read the tree: let the save go on (the URL path is still built from the parent).
  }
  return true
}

type Exec = { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> }

/** Drizzle, inside the request's transaction when there is one (as Payload's adapter does). */
const db = async (req: PayloadRequest): Promise<Exec> => {
  const adapter = req.payload.db as unknown as { drizzle: Exec; sessions?: Record<string, { db: Exec }> }
  const tx = req.transactionID ? adapter.sessions?.[String(await req.transactionID)]?.db : undefined
  return tx ?? adapter.drizzle
}

/** The live (main table) path: draft saves do not change it. */
const livePath = async (req: PayloadRequest, id: number | string): Promise<string | null> => {
  const { rows } = await (await db(req)).execute(sql`select path from pages where id = ${Number(id)}`)
  const p = rows[0]?.path
  return typeof p === 'string' ? p : null
}

const KEY = 'kcOldPagePath'

const isDraftOnlySave = (req: PayloadRequest, data: Record<string, unknown> | undefined) => {
  const q = (req.query ?? {}) as Record<string, unknown>
  return (q.draft === 'true' || q.draft === true) && data?._status !== 'published'
}

/** beforeChange: the page's live path before the save. */
export const rememberPagePath: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== 'update' || !originalDoc?.id || isDraftOnlySave(req, data)) return data
  try {
    const path = await livePath(req, originalDoc.id)
    if (path) ((req.context[KEY] ??= {}) as Record<string, string>)[String(originalDoc.id)] = path
  } catch (err) {
    req.payload.logger.warn({ err, msg: `Could not read the path of page #${String(originalDoc.id)}` })
  }
  return data
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&')

/**
 * afterChange: the live path changed, so every sub-page's path follows (one SQL update for the
 * pages and one for their latest versions). Written directly: saving each sub-page through Payload
 * would publish (or unpublish) its pending draft. No hooks run, so nothing loops; the page's own
 * save already clears the whole website cache (an address changed).
 */
export const cascadePagePaths: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== 'update') return doc
  const map = req.context[KEY] as Record<string, string> | undefined
  const oldPath = map?.[String(doc.id)]
  if (!oldPath) return doc
  delete map![String(doc.id)]
  const newPath = await livePath(req, doc.id)
  if (!newPath || newPath === oldPath) return doc
  const exec = await db(req)
  const like = `${escapeLike(oldPath)}%`
  const from = oldPath.length + 1
  // A sub-page would land on an address another page already has: stop the whole save (rolled back).
  const clash = await exec.execute(sql`
    select o.path from pages o
    where o.path in (select ${newPath} || substr(c.path, ${from}) from pages c where c.path like ${like} and c.id <> ${Number(doc.id)})
      and not (o.path like ${like})
    limit 1`)
  if (clash.rows.length) {
    throw new APIError(`A sub-page of this page would move to ${String(clash.rows[0].path)}, which another page already uses. Change that page first.`, 400, null, true)
  }
  try {
    const { rows } = await exec.execute(sql`
      update pages set path = ${newPath} || substr(path, ${from})
      where path like ${like} and id <> ${Number(doc.id)}
      returning id, path, _status, deleted_at`)
    if (!rows.length) return doc
    const ids = rows.map((r) => Number(r.id))
    await exec.execute(sql`
      update _pages_v set version_path = ${newPath} || substr(version_path, ${from})
      where latest = true and version_path like ${like} and parent_id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`)
    req.payload.logger.info(`Pages: ${rows.length} sub-page address(es) moved from ${oldPath} to ${newPath}`)

    // Live sub-pages: a 301 from each old address (the edit screen's prompt only covers the page itself).
    for (const r of rows) {
      if (r._status !== 'published' || r.deleted_at) continue
      const to = String(r.path)
      const old = oldPath + to.slice(newPath.length)
      await ensureRedirect(req, { from: old, to, collection: 'pages', id: Number(r.id) })
    }
  } catch (err) {
    req.payload.logger.error({ err, msg: `Could not update the sub-page addresses under ${oldPath}` })
  }
  return doc
}
