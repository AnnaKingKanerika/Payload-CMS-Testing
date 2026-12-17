import type { CollectionSlug, Field, PayloadRequest } from 'payload'

import { sql } from '@payloadcms/db-postgres'
import { formatAdminURL } from 'payload/shared'

/**
 * Where a Media file is used ("Used in" on a media item, and the check that refuses deleting a used
 * file): upload / relationship fields, rich text (upload nodes and block fields), Elementor layouts
 * and HTML / URL text that links to the file by name, in every collection and in Settings.
 * One query per table, never one per document.
 */

/** One place a file is used. */
export type MediaUsage = {
  /** Collection or global slug. */
  slug: string
  kind: 'collection' | 'global'
  /** "Pages", "Blogs", "Settings → General". */
  label: string
  id: string | null
  title: string
  status: 'draft' | 'published' | null
  trashed: boolean
  /** Admin edit screen. */
  adminURL: string
  /** "field": an image / file field (featured image, SEO image …); "content": rich text, layouts, HTML. */
  via: 'field' | 'content'
}

type MediaLike = { id: number | string; filename?: string | null; sizes?: unknown }

/** Content that is not searched for a file's use (the file list itself, logs, form answers, exports). */
const NOT_SEARCHED = new Set(['media', 'exports', 'imports', 'form-entries', 'form-submissions'])

/**
 * Names of upload fields inside rich text blocks (block library, Elementor layout widgets): stored
 * in the rich text JSON as "image": 123, so they are found with a pattern on that JSON.
 */
const BLOCK_UPLOAD_KEYS = [
  'image', 'images', 'imageMobile', 'file', 'photo', 'icon', 'poster', 'media', 'logo', 'logos', 'bannerImage',
  'featuredImage', 'defaultImage', 'siteIcon', 'author_profile_picture', 'background', 'backgroundImage', 'video', 'audio', 'pdf',
]

type Exec = { execute: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> }

/**
 * The database, outside any running transaction: these are read-only searches, and a failed query
 * inside a delete's transaction would abort the delete itself.
 */
const dbOf = (req: PayloadRequest): Exec | null => (req.payload.db as unknown as { drizzle?: Exec }).drizzle ?? null

type TableInfo = { json: string[]; text: string[]; types: Map<string, string> }

/** Columns of every table, read once per server start. */
let columnsCache: Promise<Map<string, TableInfo>> | null = null
const tableColumns = (exec: Exec) => {
  columnsCache ??= exec
    .execute(sql`select table_name, column_name, data_type from information_schema.columns where table_schema = current_schema()`)
    .then(({ rows }) => {
      const map = new Map<string, TableInfo>()
      for (const r of rows) {
        const table = String(r.table_name)
        const column = String(r.column_name)
        if (!/^[a-z0-9_]+$/.test(table) || !/^[a-z0-9_]+$/.test(column)) continue
        const type = String(r.data_type)
        const entry: TableInfo = map.get(table) ?? { json: [], text: [], types: new Map() }
        entry.types.set(column, type)
        // Ids and bookkeeping columns (_parent_id, _path …) never hold a file link.
        if (column !== 'id' && !column.startsWith('_')) {
          if (type.startsWith('json')) entry.json.push(column)
          else if (type === 'text' || type === 'character varying') entry.text.push(column)
        }
        map.set(table, entry)
      }
      return map
    })
    .catch((e) => {
      columnsCache = null
      throw e
    })
  return columnsCache
}

/** Where-paths of the upload / relationship fields to Media in a collection (also inside groups, arrays and blocks). */
export function mediaFieldPaths(fields: Field[], prefix = '', inBlocks = false): { path: string; inBlocks: boolean }[] {
  const out: { path: string; inBlocks: boolean }[] = []
  for (const f of fields) {
    if (f.type === 'tabs') {
      for (const tab of f.tabs) out.push(...mediaFieldPaths(tab.fields, 'name' in tab && tab.name ? `${prefix}${tab.name}.` : prefix, inBlocks))
      continue
    }
    if (f.type === 'row' || f.type === 'collapsible') {
      out.push(...mediaFieldPaths(f.fields, prefix, inBlocks))
      continue
    }
    const name = 'name' in f ? f.name : undefined
    if (f.type === 'group') out.push(...mediaFieldPaths(f.fields, name ? `${prefix}${name}.` : prefix, inBlocks))
    else if (f.type === 'array' && name) out.push(...mediaFieldPaths(f.fields, `${prefix}${name}.`, inBlocks))
    else if (f.type === 'blocks' && name) {
      for (const block of f.blocks ?? []) out.push(...mediaFieldPaths(block.fields, `${prefix}${name}.`, true))
    } else if ((f.type === 'upload' || f.type === 'relationship') && name) {
      if (f.relationTo === 'media') out.push({ path: `${prefix}${name}`, inBlocks })
    }
  }
  // The same path can come from several blocks.
  return out.filter((p, i) => out.findIndex((q) => q.path === p.path) === i)
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&')
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const quoted = (name: string) => sql.raw(`"${name}"`)

/**
 * The tables of one collection: its own table, its block / array tables ("pages_blocks_hero",
 * "pages_faq_field" …) and its drafts' table ("_pages_v", latest version only). A table belongs to
 * the collection whose table name is the longest match, so "pages_x" of a collection "pages-x" is
 * not counted for Pages. Block tables of drafts are not searched (drafts are searched in rich text
 * and layouts, where nearly all content is).
 */
function tablesOf(main: string, all: Map<string, TableInfo>, mains: string[]): { table: string; kind: 'main' | 'draft' | 'child' }[] {
  const longer = mains.filter((m) => m.length > main.length && m.startsWith(`${main}_`))
  const out: { table: string; kind: 'main' | 'draft' | 'child' }[] = []
  for (const t of all.keys()) {
    if (t === main) out.push({ table: t, kind: 'main' })
    else if (t === `_${main}_v`) out.push({ table: t, kind: 'draft' })
    else if (t.startsWith(`${main}_`) && !longer.some((m) => t === m || t.startsWith(`${m}_`))) out.push({ table: t, kind: 'child' })
  }
  return out
}

/** The table a block / array table hangs under: the longest other table name it starts with. */
const parentTable = (table: string, all: Map<string, TableInfo>) => {
  let best: string | null = null
  for (const t of all.keys()) if (t !== table && table.startsWith(`${t}_`) && (!best || t.length > best.length)) best = t
  return best
}

const isNumberType = (type: string | undefined) => type === 'integer' || type === 'bigint' || type === 'numeric'
const idList = (ids: unknown[]) => sql.join(ids.map((v) => sql`${String(v)}`), sql.raw(', '))

/**
 * Document ids for the parent ids found in a block / array table: followed up through the tables
 * above it ("_parent_id") until the parent is the document itself (a number).
 */
async function documentIds(exec: Exec, all: Map<string, TableInfo>, main: string, table: string, parentIds: unknown[]): Promise<string[]> {
  let current = table
  let ids = parentIds.filter((v) => v !== null && v !== undefined)
  for (let depth = 0; depth < 6 && ids.length; depth++) {
    if (isNumberType(all.get(current)?.types.get('_parent_id'))) return [...new Set(ids.map(String))]
    const parent = parentTable(current, all)
    if (!parent || parent === main) return parent === main ? [...new Set(ids.map(String))] : []
    if (!all.get(parent)?.types.has('_parent_id')) return []
    const { rows } = await exec.execute(sql`select distinct _parent_id from ${quoted(parent)} where id::text in (${idList(ids)})`)
    ids = rows.map((r) => r._parent_id).filter((v) => v !== null && v !== undefined)
    current = parent
  }
  return []
}

/**
 * Every place a media file is used, up to `max` (`more`: the list stopped there, there may be more). Covers:
 *  - upload / relationship fields to Media (featured image, SEO image, block images …), drafts too;
 *  - rich text: upload nodes ("type": "upload", "value": 123) and block library / Elementor widget
 *    fields ("image": 123);
 *  - Elementor layouts, HTML and URL text that link to the file or one of its sizes by name
 *    (/api/media/file/<name>, or the kanerika.com address with the same name);
 *  - Settings (site icon, SEO default image …).
 */
export async function findMediaUsage(req: PayloadRequest, media: MediaLike, max = 200): Promise<{ usages: MediaUsage[]; more: boolean }> {
  const id = Number(media.id)
  const adminRoute = req.payload.config.routes.admin
  const usages: MediaUsage[] = []
  let more = false

  const filenames = [
    media.filename,
    ...Object.values((media.sizes ?? {}) as Record<string, { filename?: string | null } | null>).map((s) => s?.filename),
  ].filter((n): n is string => typeof n === 'string' && n.length > 2)

  // "image": 123 / "logos": [4, 123] in block fields; "type": "upload", "value": 123 for rich text upload nodes (jsonb text form).
  const idRegex = Number.isFinite(id)
    ? `("(${BLOCK_UPLOAD_KEYS.map(escapeRegex).join('|')})": (${id}[,}]|\\[([0-9]+, )*${id}[],]))|("type": "upload", "value": ${id}[,}])`
    : null

  // A file's names: "photo.webp", "photo-300x200.webp" … The part they share is the quick first check.
  const nameRegex = filenames.length ? `/(${filenames.map(escapeRegex).join('|')})` : null
  const shared = filenames.reduce((a, b) => {
    let i = 0
    while (i < a.length && i < b.length && a[i] === b[i]) i++
    return a.slice(0, i)
  }, filenames[0] ?? '')
  const nameLike = shared.length >= 4 ? `%/${escapeLike(shared)}%` : '%/%'

  const exec = dbOf(req)
  const columns = exec ? await tableColumns(exec).catch(() => null) : null
  const tableNames = (req.payload.db as unknown as { tableNameMap?: Map<string, string> }).tableNameMap
  const tableOf = (slug: string) => tableNames?.get(slug.replace(/-/g, '_')) ?? slug.replace(/-/g, '_')
  const slugs = Object.keys(req.payload.collections).filter((s) => !NOT_SEARCHED.has(s) && !s.startsWith('payload-'))
  // Tables of every collection and global, so "pages_settings" of a global is not taken for a Pages block table.
  const mains = [...Object.keys(req.payload.collections), ...req.payload.config.globals.map((g) => g.slug)].map(tableOf)

  /** One collection's places (up to max + 1, so a longer list shows as "maybe more"). */
  const searchCollection = async (slug: string): Promise<MediaUsage[]> => {
    const config = req.payload.collections[slug as CollectionSlug].config
    const plural = typeof config.labels?.plural === 'string' ? config.labels.plural : slug
    const titleField = config.admin?.useAsTitle && config.admin.useAsTitle !== 'id' ? config.admin.useAsTitle : null
    const hasDrafts = Boolean(config.versions && typeof config.versions === 'object' && config.versions.drafts)
    const found = new Map<string, 'field' | 'content'>()
    const room = () => max - found.size

    // 1. Upload / relationship fields (Payload query: also finds them inside arrays and blocks, and in drafts).
    const paths = mediaFieldPaths(config.fields)
    for (const group of [paths.filter((p) => !p.inBlocks), paths.filter((p) => p.inBlocks)]) {
      if (!group.length || room() <= 0) continue
      try {
        const { docs } = await req.payload.find({
          collection: slug as CollectionSlug,
          where: { or: group.map((p) => ({ [p.path]: { equals: id } })) },
          depth: 0,
          limit: room() + 1,
          pagination: false,
          overrideAccess: true,
          draft: true,
          select: { createdAt: true } as never,
          // No req: outside the delete's transaction (see dbOf).
        })
        for (const doc of docs as unknown as { id: unknown }[]) found.set(String(doc.id), 'field')
      } catch {
        // A path the database cannot query (e.g. a block layout it stores differently): the text search below still runs.
      }
    }

    // 2. Rich text, Elementor layouts and HTML / URL text, in the collection's tables (and its drafts').
    if (exec && columns && room() > 0) {
      const main = tableOf(slug)
      for (const { table, kind } of tablesOf(main, columns, mains)) {
        if (room() <= 0) break
        const cols = columns.get(table)
        if (!cols || (!cols.json.length && !cols.text.length)) continue
        // Each JSON column is turned into text once per row ("offset 0" keeps Postgres from doing it
        // again for every pattern): on large Elementor pages that conversion is most of the time.
        // A cheap "like" goes first; the exact pattern only runs on the rows that pass it.
        const conditions: ReturnType<typeof sql>[] = []
        cols.json.forEach((_, i) => {
          const t = sql.raw(`x.j${i}`)
          if (idRegex) conditions.push(sql`(${t} like ${`%${id}%`} and ${t} ~ ${idRegex})`)
          if (nameRegex) conditions.push(sql`(${t} like ${nameLike} and ${t} ~ ${nameRegex})`)
        })
        if (nameRegex) for (const c of cols.text) conditions.push(sql`(${quoted(c)} like ${nameLike} and ${quoted(c)} ~ ${nameRegex})`)
        if (!conditions.length) continue
        const from = cols.json.length
          ? sql`${quoted(table)}, lateral (select ${sql.raw(cols.json.map((c, i) => `"${c}"::text as j${i}`).join(', '))} offset 0) x`
          : quoted(table)
        const where = sql.join(conditions, sql.raw(' or '))
        try {
          let docIds: string[] = []
          if (kind === 'main') {
            const { rows } = await exec.execute(sql`select id from ${from} where ${where} limit ${room() + 1}`)
            docIds = rows.map((r) => String(r.id))
          } else if (kind === 'draft') {
            // Only unpublished changes: a published latest version is the same as the document itself (searched above).
            const filter = [cols.types.has('latest') ? 'latest = true' : '', cols.types.has('version__status') ? `version__status = 'draft'` : '']
              .filter(Boolean)
              .map((f) => `${f} and `)
              .join('')
            const { rows } = await exec.execute(sql`select distinct parent_id from ${from} where ${sql.raw(filter)}(${where}) limit ${room() + 1}`)
            docIds = rows.map((r) => String(r.parent_id)).filter((v) => v !== 'null')
          } else if (cols.types.has('_parent_id')) {
            const { rows } = await exec.execute(sql`select distinct _parent_id from ${from} where ${where} limit ${room() + 1}`)
            docIds = await documentIds(exec, columns, main, table, rows.map((r) => r._parent_id))
          }
          for (const docId of docIds) if (!found.has(docId)) found.set(docId, 'content')
        } catch (e) {
          req.payload.logger.warn({ msg: `Media usage: ${table} could not be searched`, err: e })
        }
      }
    }
    if (!found.size) return []

    const ids = [...found.keys()].slice(0, max + 1)
    // Titles and status, Trash included (a collection without Trash: asked again without it).
    const select: Record<string, true> = { createdAt: true }
    if (titleField) select[titleField] = true
    if (hasDrafts) select._status = true
    const titles = (withTrash: boolean) =>
      req.payload
        .find({
          collection: slug as CollectionSlug,
          where: { id: { in: ids } },
          depth: 0,
          limit: ids.length,
          pagination: false,
          overrideAccess: true,
          draft: true,
          ...(withTrash ? { trash: true } : {}),
          select: (withTrash ? { ...select, deletedAt: true } : select) as never,
        })
        .then((r) => r.docs as unknown as Record<string, unknown>[])
    const docs = await titles(Boolean(config.trash)).catch(() => titles(false)).catch(() => [] as Record<string, unknown>[])
    const byId = new Map(docs.map((d) => [String(d.id), d]))
    return ids.map((docId) => {
      const doc = byId.get(docId)
      const rawTitle = doc && titleField ? doc[titleField] : null
      const status = doc?._status === 'draft' || doc?._status === 'published' ? (doc._status as 'draft' | 'published') : null
      return {
        slug,
        kind: 'collection',
        label: plural,
        id: docId,
        title: typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim().slice(0, 120) : `#${docId}`,
        status,
        trashed: Boolean(doc?.deletedAt),
        adminURL: formatAdminURL({ adminRoute, path: `/collections/${slug}/${docId}` }),
        via: found.get(docId) ?? 'content',
      } satisfies MediaUsage
    })
  }

  // Collections are searched side by side (Pages' layouts take the longest).
  const perCollection = await Promise.all(slugs.map((slug) => searchCollection(slug).catch(() => [] as MediaUsage[])))
  for (const list of perCollection) {
    for (const u of list) {
      if (usages.length >= max) {
        more = true
        break
      }
      usages.push(u)
    }
  }

  // 3. Settings (site icon, SEO default image …).
  const idInValue = new RegExp(`(^|[\\[,])${id}([\\],]|$)`)
  const inSettings = await Promise.all(
    req.payload.config.globals.map(async (g): Promise<MediaUsage | null> => {
      const doc = (await req.payload.findGlobal({ slug: g.slug as never, depth: 0, overrideAccess: true }).catch(() => null)) as Record<string, unknown> | null
      if (!doc) return null
      // The value at each Media field's path (arrays give a list), as JSON: "12", "[3,12]".
      const byField = mediaFieldPaths(g.fields).some((p) => {
        let v: unknown = doc
        for (const part of p.path.split('.')) {
          v = Array.isArray(v) ? v.flatMap((x) => (x as Record<string, unknown> | null)?.[part] ?? []) : (v as Record<string, unknown> | null)?.[part]
        }
        return idInValue.test(JSON.stringify(v ?? null))
      })
      const json = JSON.stringify(doc)
      if (!byField && !filenames.some((n) => json.includes(`/${n}`))) return null
      return {
        slug: g.slug,
        kind: 'global',
        label: 'Settings',
        id: null,
        title: typeof g.label === 'string' ? g.label : g.slug,
        status: null,
        trashed: false,
        adminURL: formatAdminURL({ adminRoute, path: `/globals/${g.slug}` }),
        via: byField ? 'field' : 'content',
      }
    }),
  )
  for (const u of inSettings) {
    if (!u) continue
    if (usages.length >= max) {
      more = true
      break
    }
    usages.push(u)
  }
  return { usages, more }
}

/** 'Blogs “AI in Banking” (#123)' / 'Settings → General', for messages. */
export const usageText = (u: MediaUsage) =>
  u.kind === 'global' ? `Settings → ${u.title}` : u.title.startsWith('#') ? `${u.label} ${u.title}` : `${u.label} “${u.title.slice(0, 80)}” (#${u.id})`
