import type { ListViewServerProps } from 'payload'
import type { Where } from 'payload'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { cleanEmptyDrafts } from '../../../lib/admin/emptyDrafts'
import { scheduledPublishes } from '../../../lib/admin/schedule'
import { GENERAL_SETTINGS_SLUG } from '../../../lib/loginGate'
import { getLinker } from '../../../lib/site/data'
import { docPath, previewURL } from '../../../lib/site/routes'
import { ListClient } from './ListClient'
import {
  columnsFor,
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

/**
 * WordPress-style list screen for content collections: status links with counts, search,
 * bulk actions, month and category filters, sortable columns, row actions and Screen Options.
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
  const adminRoute = payload.config.routes.admin
  const baseHref = formatAdminURL({ adminRoute, path: `/collections/${slug}` })
  const query = parseQuery(searchParams, cfg)
  const columns = columnsFor(cfg)
  const perms = permissions?.collections?.[slug]
  const access = { overrideAccess: false, user } as const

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

  // Filters -> where.
  const and: Where[] = []
  if (query.status === 'publish') and.push({ _status: { equals: 'published' } })
  if (query.status === 'future') and.push({ id: { in: scheduledIds.length ? scheduledIds : ['0'] } }, { _status: { equals: 'draft' } })
  if (query.status === 'draft') and.push({ _status: { equals: 'draft' } })
  // Trash view: only trashed documents (the other views never include them).
  const inTrash = query.status === 'trash'
  if (inTrash) and.push({ deletedAt: { exists: true } })
  if (query.status === 'mine' && user && cfg.hasAuthor) and.push({ author: { equals: user.id } })
  if (query.cornerstone) and.push({ 'meta.cornerstone': { equals: true } })
  if (query.s) and.push({ or: [{ title: { like: query.s } }, { slug: { like: query.s } }] })
  if (query.author && cfg.hasAuthor) and.push({ author: { equals: query.author } })
  for (const [field, id] of Object.entries(query.terms)) and.push({ [field]: { in: [id] } })
  if (query.m) {
    const y = Number(query.m.slice(0, 4))
    const mo = Number(query.m.slice(4)) - 1
    and.push({
      publishedAt: {
        greater_than_equal: new Date(Date.UTC(y, mo, 1)).toISOString(),
        less_than: new Date(Date.UTC(y, mo + 1, 1)).toISOString(),
      },
    })
  }
  // Empty "(no title)" drafts left by autosave, older than an hour, are removed before listing.
  await cleanEmptyDrafts(payload, slug)

  const where: Where = and.length ? { and } : {}
  const sortField = query.orderby === 'title' ? 'title' : query.orderby === 'modified' ? 'updatedAt' : 'publishedAt'

  const taxonomyOrder = cfg.taxonomies.find((t) => t.field === 'categories') ?? cfg.taxonomies[0]

  const [result, all, mine, publish, draft, trashed, cornerstone, monthDocs, termOptions, general, linker] = await Promise.all([
    payload.find({
      collection: slug,
      where,
      depth: 1,
      limit: prefs.perPage,
      page: query.paged,
      sort: inTrash && query.orderby === 'date' ? `${query.order === 'desc' ? '-' : ''}deletedAt` : `${query.order === 'desc' ? '-' : ''}${sortField}`,
      trash: inTrash,
      ...access,
    }),
    payload.count({ collection: slug, ...access }),
    cfg.hasAuthor && user ? payload.count({ collection: slug, where: { author: { equals: user.id } }, ...access }) : null,
    payload.count({ collection: slug, where: { _status: { equals: 'published' } }, ...access }),
    payload.count({ collection: slug, where: { _status: { equals: 'draft' } }, ...access }),
    payload.count({ collection: slug, where: { deletedAt: { exists: true } }, trash: true, ...access }),
    payload.count({ collection: slug, where: { 'meta.cornerstone': { equals: true } }, ...access }),
    payload.find({
      collection: slug,
      depth: 0,
      limit: 0,
      pagination: false,
      select: { publishedAt: true },
      where: { publishedAt: { exists: true } },
      ...access,
    }),
    taxonomyOrder
      ? payload.find({
          collection: taxonomyOrder.relationTo as 'categories',
          depth: 0,
          limit: 200,
          sort: 'name',
          select: { name: true },
          ...access,
        })
      : null,
    payload.findGlobal({ slug: GENERAL_SETTINGS_SLUG, depth: 0, overrideAccess: true }).catch(() => null),
    getLinker(),
  ])
  const timeZone = (general as { timezone?: string } | null)?.timezone || 'UTC'

  // "All dates" dropdown: months that have content, newest first.
  const monthSet = new Set<string>()
  for (const d of monthDocs.docs as unknown as Doc[]) {
    if (typeof d.publishedAt === 'string') monthSet.add(d.publishedAt.slice(0, 7).replace('-', ''))
  }
  const months = [...monthSet]
    .sort()
    .reverse()
    .map((v) => ({ value: v, label: `${MONTHS[Number(v.slice(4)) - 1]} ${v.slice(0, 4)}` }))

  // Published rows whose newest version is a draft: saved edits that are not live ("Changed").
  const publishedIds = (result.docs as unknown as Doc[]).filter((d) => d._status === 'published').map((d) => d.id)
  const changedIds = new Set<string>()
  if (publishedIds.length && !inTrash) {
    const latest = await payload
      .findVersions({
        collection: slug,
        where: { and: [{ parent: { in: publishedIds } }, { latest: { equals: true } }] },
        depth: 0,
        limit: publishedIds.length,
        pagination: false,
        ...access,
      })
      .catch(() => null)
    for (const v of latest?.docs ?? []) {
      const version = v as unknown as { parent: number | string | { id: number | string }; version?: { _status?: string } }
      if (version.version?._status === 'draft') changedIds.add(String(typeof version.parent === 'object' ? version.parent.id : version.parent))
    }
  }

  const canDelete = Boolean(perms?.delete)
  const rows: Row[] = (result.docs as unknown as Doc[]).map((doc) => {
    const published = doc._status === 'published'
    const scheduledAt = !published ? scheduled.get(String(doc.id)) : undefined
    const meta = (doc.meta ?? {}) as { title?: string | null; description?: string | null; cornerstone?: boolean | null }
    const dateISO = (published ? doc.publishedAt : null) ?? doc.updatedAt
    const trashedAt = typeof doc.deletedAt === 'string' ? doc.deletedAt : undefined
    return {
      id: String(doc.id),
      title: String(doc.title || '(no title)'),
      slug: typeof doc.slug === 'string' ? doc.slug : '',
      status: published ? 'published' : scheduledAt ? 'scheduled' : 'draft',
      changed: published && changedIds.has(String(doc.id)),
      publishedAt: typeof doc.publishedAt === 'string' ? doc.publishedAt : undefined,
      scheduledAt,
      excerpt: cfg.hasExcerpt && typeof doc.excerpt === 'string' ? doc.excerpt : undefined,
      editHref: formatAdminURL({ adminRoute, path: `/collections/${slug}/${doc.id}` }),
      viewHref: trashedAt ? null : published ? docPath(linker, slug, doc as never) : previewURL(slug, doc.id),
      author: cfg.hasAuthor ? nameOf(doc.author) : undefined,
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
      canDelete,
    }
  })

  // Labels for filters set by clicking an author or a term in the table.
  const activeFilterLabels: string[] = []
  if (query.author) {
    const a = rows.find((r) => r.author?.id === query.author)?.author
    activeFilterLabels.push(`Author: ${a?.name ?? `#${query.author}`}`)
  }
  for (const [field, id] of Object.entries(query.terms)) {
    if (field === taxonomyOrder?.field) continue
    const t = cfg.taxonomies.find((x) => x.field === field)
    const term = rows.flatMap((r) => r.terms[field] ?? []).find((x) => x.id === id)
    activeFilterLabels.push(`${t?.label ?? field}: ${term?.name ?? `#${id}`}`)
  }

  const data: ListData = {
    collection: slug,
    singular: labelOf(collectionConfig.labels?.singular, slug),
    plural: labelOf(collectionConfig.labels?.plural, slug),
    newHref: perms?.create ? formatAdminURL({ adminRoute, path: `/collections/${slug}/create` }) : null,
    baseHref,
    query,
    counts: { all: all.totalDocs, mine: mine?.totalDocs, publish: publish.totalDocs, future: scheduledCount, draft: draft.totalDocs, trash: trashed.totalDocs, cornerstone: cornerstone.totalDocs },
    rows,
    totalDocs: result.totalDocs,
    totalPages: Math.max(1, result.totalPages),
    columns,
    prefs,
    months,
    termFilter: taxonomyOrder
      ? {
          field: taxonomyOrder.field,
          label: taxonomyOrder.label,
          options: (termOptions?.docs ?? []).map((d) => ({ id: String(d.id), name: String((d as Named).name ?? d.id) })),
        }
      : null,
    activeFilterLabels,
    hasAuthor: cfg.hasAuthor,
    canCreate: Boolean(perms?.create),
    canDelete,
    canUpdate: Boolean(perms?.update),
  }

  return <ListClient data={data} menu={(props as { listMenuItems?: React.ReactNode[] }).listMenuItems} />
}
