import type { CollectionSlug, ListViewServerProps, PopulateType, SelectType, Where } from 'payload'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { scheduledPublishes } from '../../../lib/admin/schedule'
import { GENERAL_SETTINGS_SLUG } from '../../../lib/loginGate'
import { PAGE_TEMPLATES } from '../../../lib/site/pageTemplates'
import { getLinker } from '../../../lib/site/data'
import { docPath, previewURL } from '../../../lib/site/routes'
import { cleanEmptyDrafts } from './emptyDrafts'
import { ListClient } from './ListClient'
import {
  columnsFor,
  extrasFor,
  listPrefKey,
  normalisePrefs,
  parseQuery,
  type ListData,
  type Row,
  type WPListConfig,
} from './shared'
import './index.scss'

type Doc = Record<string, unknown> & { id: number | string }
type Named = { id: number | string; name?: string | null; title?: string | null; email?: string }

const labelOf = (label: unknown, fallback: string) => (typeof label === 'string' ? label : fallback)

const nameOf = (v: unknown): { id: string; name: string } | null => {
  if (!v || typeof v !== 'object') return null
  const n = v as Named
  return { id: String(n.id), name: n.name || n.title || n.email || `#${n.id}` }
}

/** Id of a relationship value, populated or not. */
const relId = (v: unknown): string | null => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'object') return 'id' in (v as object) ? String((v as { id: unknown }).id) : null
  return String(v)
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "2026/11/19 at 11:28 am", as in the WordPress list. */
const formatWhen = (iso: string, timeZone: string) => {
  const d = new Date(iso)
  let parts: Record<string, string>
  try {
    parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
        .formatToParts(d)
        .map((p) => [p.type, p.value]),
    )
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ')
  }
  return `${parts.year}/${parts.month}/${parts.day} at ${parts.hour}:${parts.minute} ${(parts.dayPeriod ?? '').toLowerCase()}`
}

/** "YYYYMM" of a date in the site's time zone (Settings → General), as WordPress files posts by month. */
const monthKey = (iso: string, timeZone: string): string => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]),
    )
    return `${p.year}${p.month}`
  } catch {
    return iso.slice(0, 7).replace('-', '')
  }
}

/** Terms or pages in tree order (parents first, children right after), with their nesting level. */
function treeOrder<T extends { id: number | string; parent?: unknown }>(items: T[], compare: (a: T, b: T) => number): { item: T; depth: number }[] {
  const byId = new Map(items.map((i) => [String(i.id), i]))
  const children = new Map<string, T[]>()
  const roots: T[] = []
  for (const i of items) {
    const p = relId(i.parent)
    if (p && p !== String(i.id) && byId.has(p)) children.set(p, [...(children.get(p) ?? []), i])
    else roots.push(i)
  }
  const out: { item: T; depth: number }[] = []
  const seen = new Set<string>()
  const walk = (list: T[], depth: number) => {
    for (const i of [...list].sort(compare)) {
      const id = String(i.id)
      if (seen.has(id)) continue
      seen.add(id)
      out.push({ item: i, depth })
      walk(children.get(id) ?? [], depth + 1)
    }
  }
  walk(roots, 0)
  // A parent loop (A under B under A) has no root: list what is left at the top level.
  walk(items.filter((i) => !seen.has(String(i.id))), 0)
  return out
}

const byName = (a: { name?: unknown }, b: { name?: unknown }) => String(a.name ?? '').localeCompare(String(b.name ?? ''))
const indent = (depth: number) => '— '.repeat(depth)

/**
 * WordPress-style list screen for content collections: status links with counts, search,
 * bulk actions, month and taxonomy filters, sortable columns, row actions and Screen Options.
 * Every query runs with the logged-in user's access, so authors see what WordPress would show them.
 */
export async function ListView(props: ListViewServerProps) {
  const { collectionConfig, payload, permissions, searchParams, user } = props
  const slug = collectionConfig.slug
  const cfg = (collectionConfig.admin?.custom as { wpList?: WPListConfig } | undefined)?.wpList ?? {
    hasAuthor: false,
    hasExcerpt: false,
    taxonomies: [],
  }
  const extras = extrasFor(slug, cfg)
  const fieldNames = new Set(collectionConfig.flattenedFields.map((f) => f.name))
  const has = (name: string) => fieldNames.has(name)
  const adminRoute = payload.config.routes.admin
  const baseHref = formatAdminURL({ adminRoute, path: `/collections/${slug}` })
  const query = parseQuery(searchParams, cfg)
  // Sorts this collection does not offer fall back to the date.
  if ((query.orderby === 'event' && !extras.eventDateField) || (query.orderby === 'hierarchy' && !extras.hasParent)) query.orderby = 'date'
  const columns = columnsFor(cfg, extras)
  const perms = permissions?.collections?.[slug]
  const access = { overrideAccess: false, user } as const

  // Who may change which row, as in the collection's access rules (createContentType.ts): administrators
  // and editors every row, the SEO team edits any row (not trash), authors only their own rows.
  const role = (user as { role?: string } | null)?.role
  const userId = user ? String(user.id) : ''
  const isEditor = role === 'administrator' || role === 'editor'
  const knownRole = isEditor || role === 'author' || role === 'seo-team'
  const owns = (doc: Doc) => cfg.hasAuthor && role === 'author' && relId(doc.author) === userId
  const canUpdateRow = (doc: Doc) => Boolean(perms?.update) && (!knownRole || isEditor || role === 'seo-team' || owns(doc))
  const canDeleteRow = (doc: Doc) => Boolean(perms?.delete) && (!knownRole || isEditor || owns(doc))

  // Screen Options, saved per user.
  let prefs = normalisePrefs(undefined, columns)
  if (user) {
    const { docs } = await payload.find({
      collection: 'payload-preferences',
      depth: 0,
      limit: 1,
      pagination: false,
      where: {
        and: [
          { key: { equals: listPrefKey(slug) } },
          { 'user.relationTo': { equals: user.collection } },
          { 'user.value': { equals: user.id } },
        ],
      },
    })
    prefs = normalisePrefs(docs[0]?.value, columns)
  }

  // Scheduled (WordPress's "future" status): drafts with a pending publish job.
  const scheduled = await scheduledPublishes(payload, slug)
  const scheduledIds = [...scheduled.keys()]
  const scheduledCount = scheduledIds.length
    ? (await payload.count({ collection: slug, where: { and: [{ id: { in: scheduledIds } }, { _status: { equals: 'draft' } }] }, ...access })).totalDocs
    : 0
  // Drafts: drafts that are not Scheduled (WordPress lists those under Scheduled only).
  const draftWhere: Where = scheduledIds.length
    ? { and: [{ _status: { equals: 'draft' } }, { id: { not_in: scheduledIds } }] }
    : { _status: { equals: 'draft' } }

  // Pending (WordPress's "Pending Review"): the newest version was submitted for review and not
  // published since (src/lib/admin/review.ts). Drafts live in the versions, so they are read there.
  const hasReview = Boolean(cfg.hasReview) && has('reviewStatus')
  const pendingIds = hasReview
    ? (
        (
          await payload
            .findVersions({
              collection: slug,
              where: { and: [{ latest: { equals: true } }, { 'version.reviewStatus': { equals: 'pending' } }, { 'version._status': { equals: 'draft' } }] },
              depth: 0,
              limit: 0,
              pagination: false,
              select: { parent: true } as SelectType,
              ...access,
            })
            .catch(() => null)
        )?.docs ?? []
      )
        .map((v) => relId((v as { parent?: unknown }).parent))
        .filter((id): id is string => Boolean(id))
    : []
  const pendingSet = new Set(pendingIds)
  const pendingCount = pendingIds.length ? (await payload.count({ collection: slug, where: { id: { in: pendingIds } }, ...access })).totalDocs : 0

  // Filters -> where. The month filter is applied after loading (dates in the site's time zone).
  const and: Where[] = []
  if (query.status === 'publish') and.push({ _status: { equals: 'published' } })
  if (query.status === 'future') and.push({ id: { in: scheduledIds.length ? scheduledIds : ['0'] } }, { _status: { equals: 'draft' } })
  if (query.status === 'draft') and.push(draftWhere)
  if (query.status === 'pending') and.push({ id: { in: pendingIds.length ? pendingIds : ['0'] } })
  // Trash view: only trashed documents (the other views never include them).
  const inTrash = query.status === 'trash'
  if (inTrash) and.push({ deletedAt: { exists: true } })
  if (query.status === 'mine' && user && cfg.hasAuthor) and.push({ author: { equals: user.id } })
  if (query.cornerstone) and.push({ 'meta.cornerstone': { equals: true } })
  if (query.s) {
    const or: Where[] = [{ title: { like: query.s } }, { slug: { like: query.s } }]
    if (cfg.hasExcerpt && has('excerpt')) or.push({ excerpt: { like: query.s } })
    if (extras.searchPath && has('path')) {
      // A pasted address works too: "https://kanerika.com/services/ai/", "/services/ai", "services/ai/".
      const path = query.s
        .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, '')
        .replace(/[?#].*$/, '')
        .replace(/^\/+|\/+$/g, '')
      if (path) or.push({ path: { like: path } })
    }
    and.push({ or })
  }
  if (query.author && cfg.hasAuthor) and.push({ author: { equals: query.author } })
  for (const [field, id] of Object.entries(query.terms)) and.push({ [field]: { in: [id] } })

  // Empty "(no title)" drafts left by autosave, older than an hour, are removed before listing.
  await cleanEmptyDrafts(payload, slug)

  const where: Where = and.length ? { and } : {}

  // Only the fields the list shows (no content or layouts), and only names and titles of related items.
  const select: Record<string, unknown> = { updatedAt: true, createdAt: true }
  for (const name of ['title', 'slug', 'path', 'parent', '_status', 'publishedAt', 'deletedAt', 'excerpt', 'author', 'primaryCategory', extras.eventDateField, ...cfg.taxonomies.map((t) => t.field)]) {
    if (name && has(name)) select[name] = true
  }
  if (has('meta')) select.meta = { title: true, description: true, cornerstone: true }
  const populate: Record<string, Record<string, true>> = { users: { name: true, email: true }, pages: { title: true } }
  for (const t of cfg.taxonomies) populate[t.relationTo] = { name: true, slug: true }

  const filterTaxonomies = extras.filterFields
    .map((field) => cfg.taxonomies.find((t) => t.field === field))
    .filter((t): t is WPListConfig['taxonomies'][number] => Boolean(t))
  const hierarchical = (relationTo: string) =>
    Boolean(payload.collections[relationTo as CollectionSlug]?.config.flattenedFields.some((f) => f.name === 'parent'))
  const loadTerms = (relationTo: string) =>
    payload
      .find({
        collection: relationTo as CollectionSlug,
        depth: 0,
        limit: 0,
        pagination: false,
        sort: 'name',
        select: (hierarchical(relationTo) ? { name: true, parent: true } : { name: true }) as SelectType,
        ...access,
      })
      .then((r) => treeOrder(r.docs as unknown as (Named & { parent?: unknown })[], byName).map(({ item, depth }) => ({ id: String(item.id), name: `${indent(depth)}${item.name ?? item.id}` })))
      .catch(() => [] as { id: string; name: string }[])

  // Quick Edit choices: Author (editors and administrators), Categories, Parent page.
  const categoriesTax = cfg.taxonomies.find((t) => t.field === 'categories')
  const hasTags = cfg.taxonomies.some((t) => t.field === 'tags')

  const [all, mine, publish, draft, trashed, cornerstone, monthDocs, termLists, general, linker, authorOptions, categoryOptions, pageTree] = await Promise.all([
    payload.count({ collection: slug, ...access }),
    cfg.hasAuthor && user ? payload.count({ collection: slug, where: { author: { equals: user.id } }, ...access }) : null,
    payload.count({ collection: slug, where: { _status: { equals: 'published' } }, ...access }),
    payload.count({ collection: slug, where: draftWhere, ...access }),
    payload.count({ collection: slug, where: { deletedAt: { exists: true } }, trash: true, ...access }),
    payload.count({ collection: slug, where: { 'meta.cornerstone': { equals: true } }, ...access }),
    // Every item's date, for the "All dates" dropdown (drafts by their last change, as the Date column).
    payload.find({
      collection: slug,
      depth: 0,
      limit: 0,
      pagination: false,
      select: { _status: true, publishedAt: true, updatedAt: true } as SelectType,
      ...access,
    }),
    Promise.all(filterTaxonomies.map((t) => loadTerms(t.relationTo))),
    payload.findGlobal({ slug: GENERAL_SETTINGS_SLUG, depth: 0, overrideAccess: true }).catch(() => null),
    getLinker(),
    cfg.hasAuthor && isEditor && perms?.update
      ? payload
          .find({ collection: 'users', depth: 0, limit: 0, pagination: false, sort: 'name', select: { name: true, email: true }, ...access })
          .then((r) => r.docs.map((u) => nameOf(u)).filter((x): x is { id: string; name: string } => Boolean(x)))
          .catch(() => undefined)
      : undefined,
    categoriesTax && perms?.update ? loadTerms(categoriesTax.relationTo) : undefined,
    extras.hasParent && perms?.update
      ? payload
          .find({ collection: slug, depth: 0, limit: 0, pagination: false, select: { title: true, parent: true, menu_order: true } as SelectType, ...access })
          .then((r) => r.docs as unknown as Doc[])
      : undefined,
  ])
  const timeZone = (general as { timezone?: string } | null)?.timezone || 'UTC'

  /** The date the Date column shows: when trashed, scheduled, published, or last changed (drafts). */
  const shownDate = (d: Doc): string | undefined => {
    if (inTrash && typeof d.deletedAt === 'string') return d.deletedAt
    const published = d._status === 'published'
    const sched = !published ? scheduled.get(String(d.id)) : undefined
    const iso = sched ?? (published ? (d.publishedAt as string | undefined) ?? (d.updatedAt as string) : (d.updatedAt as string))
    return typeof iso === 'string' ? iso : undefined
  }

  // "All dates" dropdown: months that have content, newest first.
  const monthSet = new Set<string>()
  for (const d of monthDocs.docs as unknown as Doc[]) {
    const iso = shownDate(d)
    if (iso) monthSet.add(monthKey(iso, timeZone))
  }
  monthSet.delete('')
  const months = [...monthSet]
    .sort()
    .reverse()
    .map((v) => ({ value: v, label: `${MONTHS[Number(v.slice(4)) - 1]} ${v.slice(0, 4)}` }))

  // --- The page of rows ---
  // Sorted by the database when it can (Title, Last modified); otherwise the matching items' ids and
  // dates are loaded (a few small columns), sorted here and one page is fetched. That is how:
  //   Date: drafts sort by the date shown for them (last change), not first as "no date" (Postgres
  //         puts empty dates first in a newest-first sort);
  //   Event date: items without one go last; Hierarchy: parent, then its children (Pages);
  //   the month filter uses the site's time zone, drafts included.
  const sortDir = query.order === 'desc' ? -1 : 1
  const eventField = extras.eventDateField
  const inMemory = query.orderby === 'date' || query.orderby === 'event' || query.orderby === 'hierarchy' || Boolean(query.m)
  let pageDocs: Doc[]
  let totalDocs: number
  const depthById = new Map<string, number>()
  if (inMemory) {
    const lightSelect: Record<string, true> = { updatedAt: true }
    for (const n of ['_status', 'publishedAt']) if (has(n)) lightSelect[n] = true
    if (inTrash) lightSelect.deletedAt = true
    let extraColumns = false
    if (query.orderby === 'title' || query.orderby === 'hierarchy') extraColumns = lightSelect.title = true
    if (query.orderby === 'hierarchy') {
      lightSelect.parent = true
      if (has('menu_order')) lightSelect.menu_order = true
    }
    if (query.orderby === 'event' && eventField) extraColumns = lightSelect[eventField] = true
    // No filters: the month list above already loaded every item's dates.
    let light =
      and.length === 0 && !inTrash && !extraColumns
        ? (monthDocs.docs as unknown as Doc[])
        : ((await payload.find({ collection: slug, where, depth: 0, limit: 0, pagination: false, select: lightSelect as SelectType, trash: inTrash, ...access })).docs as unknown as Doc[])
    if (query.m) light = light.filter((d) => {
      const iso = shownDate(d)
      return Boolean(iso) && monthKey(iso!, timeZone) === query.m
    })
    const time = (v: unknown) => (typeof v === 'string' ? new Date(v).getTime() : NaN)
    const tie = (a: Doc, b: Doc) => (Number(b.id) - Number(a.id)) || 0
    let ordered: Doc[]
    if (query.orderby === 'hierarchy') {
      const tree = treeOrder(light, (a, b) => sortDir * ((Number(a.menu_order) || 0) - (Number(b.menu_order) || 0) || String(a.title ?? '').localeCompare(String(b.title ?? ''))))
      for (const { item, depth } of tree) depthById.set(String(item.id), depth)
      ordered = tree.map((t) => t.item)
    } else if (query.orderby === 'title') {
      ordered = [...light].sort((a, b) => sortDir * String(a.title ?? '').localeCompare(String(b.title ?? '')) || tie(a, b))
    } else if (query.orderby === 'modified') {
      ordered = [...light].sort((a, b) => sortDir * (time(a.updatedAt) - time(b.updatedAt)) || tie(a, b))
    } else {
      const key = (d: Doc) => time(query.orderby === 'event' && eventField ? d[eventField] : shownDate(d))
      ordered = [...light].sort((a, b) => {
        const x = key(a)
        const y = key(b)
        if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) === Number.isNaN(y) ? tie(a, b) : Number.isNaN(x) ? 1 : -1 // no date: last
        return sortDir * (x - y) || tie(a, b)
      })
    }
    totalDocs = ordered.length
    const ids = ordered.slice((query.paged - 1) * prefs.perPage, query.paged * prefs.perPage).map((d) => d.id)
    if (ids.length) {
      const res = await payload.find({
        collection: slug,
        where: { id: { in: ids } },
        depth: 1,
        limit: ids.length,
        pagination: false,
        select: select as SelectType,
        populate: populate as PopulateType,
        trash: inTrash,
        ...access,
      })
      const byId = new Map((res.docs as unknown as Doc[]).map((d) => [String(d.id), d]))
      pageDocs = ids.map((id) => byId.get(String(id))).filter((d): d is Doc => Boolean(d))
    } else pageDocs = []
  } else {
    const sortField = query.orderby === 'title' ? 'title' : 'updatedAt'
    const res = await payload.find({
      collection: slug,
      where,
      depth: 1,
      limit: prefs.perPage,
      page: query.paged,
      sort: `${query.order === 'desc' ? '-' : ''}${sortField}`,
      select: select as SelectType,
      populate: populate as PopulateType,
      trash: inTrash,
      ...access,
    })
    pageDocs = res.docs as unknown as Doc[]
    totalDocs = res.totalDocs
  }
  const totalPages = Math.max(1, Math.ceil(totalDocs / prefs.perPage))

  // Published rows whose newest version is a draft: saved edits that are not live ("Changed").
  const publishedIds = pageDocs.filter((d) => d._status === 'published').map((d) => d.id)
  const changedIds = new Set<string>()
  if (publishedIds.length && !inTrash) {
    const latest = await payload
      .findVersions({
        collection: slug,
        where: { and: [{ parent: { in: publishedIds } }, { latest: { equals: true } }] },
        depth: 0,
        limit: publishedIds.length,
        pagination: false,
        select: { parent: true, version: { _status: true } } as SelectType,
        ...access,
      })
      .catch(() => null)
    for (const v of latest?.docs ?? []) {
      const version = v as unknown as { parent: number | string | { id: number | string }; version?: { _status?: string } }
      if (version.version?._status === 'draft') changedIds.add(String(typeof version.parent === 'object' ? version.parent.id : version.parent))
    }
  }

  const canDelete = Boolean(perms?.delete)
  const editHrefOf = (id: number | string) => formatAdminURL({ adminRoute, path: `/collections/${slug}/${id}` })
  const rows: Row[] = pageDocs.map((doc) => {
    const published = doc._status === 'published'
    const scheduledAt = !published ? scheduled.get(String(doc.id)) : undefined
    const meta = (doc.meta ?? {}) as { title?: string | null; description?: string | null; cornerstone?: boolean | null }
    const dateISO = (published ? doc.publishedAt : null) ?? doc.updatedAt
    const trashedAt = typeof doc.deletedAt === 'string' ? doc.deletedAt : undefined
    const parent = extras.hasParent ? doc.parent : undefined
    const parentName = parent && typeof parent === 'object' ? nameOf(parent) : null
    const eventDate = eventField && typeof doc[eventField] === 'string' ? (doc[eventField] as string) : undefined
    return {
      id: String(doc.id),
      title: String(doc.title || '(no title)'),
      slug: typeof doc.slug === 'string' ? doc.slug : '',
      status: published ? 'published' : scheduledAt ? 'scheduled' : 'draft',
      changed: published && changedIds.has(String(doc.id)),
      pending: pendingSet.has(String(doc.id)),
      publishedAt: typeof doc.publishedAt === 'string' ? doc.publishedAt : undefined,
      scheduledAt,
      excerpt: cfg.hasExcerpt && typeof doc.excerpt === 'string' ? doc.excerpt : undefined,
      editHref: editHrefOf(doc.id),
      viewHref: trashedAt ? null : published ? docPath(linker, slug, doc as never) : previewURL(slug, doc.id),
      author: cfg.hasAuthor ? nameOf(doc.author) : undefined,
      parent: extras.hasParent ? (parentName ? { ...parentName, editHref: editHrefOf(parentName.id) } : null) : undefined,
      depth: depthById.get(String(doc.id)),
      eventDate,
      terms: Object.fromEntries(
        cfg.taxonomies.map((t) => {
          const v = doc[t.field]
          const list = (Array.isArray(v) ? v : v ? [v] : []).map(nameOf).filter((x): x is { id: string; name: string } => Boolean(x))
          return [t.field, list]
        }),
      ),
      date: trashedAt
        ? { label: 'Moved to Trash', value: formatWhen(trashedAt, timeZone), iso: trashedAt }
        : scheduledAt
          ? { label: 'Scheduled', value: formatWhen(scheduledAt, timeZone), iso: scheduledAt }
          : {
              label: published ? 'Published' : 'Last Modified',
              value: typeof dateISO === 'string' ? formatWhen(dateISO, timeZone) : '—',
              iso: typeof dateISO === 'string' ? dateISO : undefined,
            },
      trashedAt,
      seoTitle: meta.title ?? undefined,
      metaDesc: meta.description ?? undefined,
      cornerstone: meta.cornerstone === true,
      canUpdate: canUpdateRow(doc),
      canDelete: canDeleteRow(doc),
    }
  })

  // Labels for filters set by clicking an author or a term in the table (looked up when not on this page).
  const activeFilterLabels: string[] = []
  const lookupName = async (collection: string, id: string): Promise<string | undefined> => {
    const doc = await payload
      .findByID({ collection: collection as CollectionSlug, id, depth: 0, select: (collection === 'users' ? { name: true, email: true } : { name: true }) as SelectType, ...access })
      .catch(() => null)
    return doc ? nameOf(doc)?.name : undefined
  }
  if (query.author) {
    const a = rows.find((r) => r.author?.id === query.author)?.author
    activeFilterLabels.push(`Author: ${a?.name ?? (await lookupName('users', query.author)) ?? `#${query.author}`}`)
  }
  for (const [field, id] of Object.entries(query.terms)) {
    if (extras.filterFields.includes(field)) continue
    const t = cfg.taxonomies.find((x) => x.field === field)
    const term = rows.flatMap((r) => r.terms[field] ?? []).find((x) => x.id === id)
    const name = term?.name ?? (t ? await lookupName(t.relationTo, id) : undefined)
    activeFilterLabels.push(`${t?.label ?? field}: ${name ?? `#${id}`}`)
  }

  // Parent page choices for Quick Edit, in tree order ("— Child").
  const parents = pageTree
    ? treeOrder(pageTree, (a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''))).map(({ item, depth }) => ({
        id: String(item.id),
        name: `${indent(depth)}${String(item.title || '(no title)')}`,
      }))
    : undefined

  const data: ListData = {
    collection: slug,
    singular: labelOf(collectionConfig.labels?.singular, slug),
    plural: labelOf(collectionConfig.labels?.plural, slug),
    newHref: perms?.create ? formatAdminURL({ adminRoute, path: `/collections/${slug}/create` }) : null,
    baseHref,
    query,
    counts: { all: all.totalDocs, mine: mine?.totalDocs, publish: publish.totalDocs, future: scheduledCount, draft: draft.totalDocs, pending: hasReview ? pendingCount : undefined, trash: trashed.totalDocs, cornerstone: cornerstone.totalDocs },
    rows,
    totalDocs,
    totalPages,
    columns,
    prefs,
    months,
    termFilters: filterTaxonomies.map((t, i) => ({ field: t.field, label: t.label, options: termLists[i] ?? [] })),
    quickEdit: {
      authors: authorOptions,
      categories: categoryOptions,
      hasTags,
      parents,
      templates: slug === 'pages' && perms?.update && has('template') ? PAGE_TEMPLATES.map((t) => ({ id: t.value, name: t.label })) : undefined,
    },
    hasEventDate: Boolean(eventField),
    hasParent: extras.hasParent,
    activeFilterLabels,
    hasAuthor: cfg.hasAuthor,
    canCreate: Boolean(perms?.create),
    canDelete,
    canUpdate: Boolean(perms?.update),
  }

  return <ListClient data={data} menu={(props as { listMenuItems?: React.ReactNode[] }).listMenuItems} />
}
