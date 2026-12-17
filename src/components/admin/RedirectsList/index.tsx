import type { ListViewServerProps, Where } from 'payload'

import React from 'react'

import { RedirectsClient, type RedirectRow, type RedirectsData } from './RedirectsClient'

const PER_PAGE = 25
/** Collections a redirect can point at (redirectsPlugin collections in payload.config.ts). */
const TARGETS = ['posts', 'pages', 'case-studies', 'checklists', 'data-sheets', 'pillar-pages', 'webinars'] as const
const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined
/** Codes of the Code filter (the redirect "type" options in payload.config.ts). */
const CODES = ['301', '302', '307', '308', '410']

/**
 * Tools → Redirects, laid out like WordPress's Redirection plugin: search, bulk actions (activate,
 * deactivate, reset hits, delete), filters (match type, code, active / inactive), and per row the Old
 * URL with the New URL below it, Match Type, Action Type and Code. Queries run with the logged-in user's access.
 */
export async function RedirectsList(props: ListViewServerProps) {
  const { payload, searchParams, user, permissions } = props
  const q = (searchParams ?? {}) as Record<string, unknown>
  const s = (one(q.s) ?? '').trim()
  const match = one(q.match) === 'url' || one(q.match) === 'regex' ? one(q.match)! : 'all'
  const code = CODES.includes(one(q.code) ?? '') ? one(q.code)! : 'all'
  const status = one(q.status) === 'active' || one(q.status) === 'inactive' ? one(q.status)! : 'all'
  const SORTS = ['from', 'position', 'hits', 'lastAccess', 'createdAt']
  const sort = SORTS.flatMap((k) => [k, `-${k}`]).includes(one(q.sort) ?? '') ? one(q.sort)! : '-createdAt'
  const paged = Math.max(1, Number(one(q.paged)) || 1)

  const and: Where[] = []
  if (s) {
    const or: Where[] = [{ from: { like: s } }, { 'to.url': { like: s } }, { note: { like: s } }]
    // Redirects to a page / post: also found by that page's title (up to 100 matching pages per type).
    const found = await Promise.all(
      TARGETS.map(async (slug) => {
        const { docs } = await payload
          .find({ collection: slug, where: { title: { like: s } }, select: { title: true }, depth: 0, limit: 100, pagination: false, trash: true, overrideAccess: false, user })
          .catch(() => ({ docs: [] as { id: number }[] }))
        return { slug, ids: docs.map((d) => d.id) }
      }),
    )
    for (const { slug, ids } of found)
      if (ids.length) or.push({ and: [{ 'to.reference.relationTo': { equals: slug } }, { 'to.reference.value': { in: ids } }] })
    and.push({ or })
  }
  if (match === 'regex') and.push({ isPattern: { equals: true } })
  if (match === 'url') and.push({ isPattern: { not_equals: true } })
  if (code !== 'all') and.push({ type: { equals: code } })
  // Rows from before the Active switch may hold no value: they count as active.
  if (status === 'inactive') and.push({ enabled: { equals: false } })
  if (status === 'active') and.push({ or: [{ enabled: { equals: true } }, { enabled: { exists: false } }] })

  const result = await payload.find({
    collection: 'redirects',
    where: and.length ? { and } : undefined,
    depth: 1,
    limit: PER_PAGE,
    page: paged,
    // Same Pos / hits / date: the older rule first (the order the proxy uses).
    sort: [sort, 'createdAt'],
    overrideAccess: false,
    user,
  })
  const counts = {
    all: (await payload.count({ collection: 'redirects', overrideAccess: false, user })).totalDocs,
    regex: (await payload.count({ collection: 'redirects', where: { isPattern: { equals: true } }, overrideAccess: false, user })).totalDocs,
    inactive: (await payload.count({ collection: 'redirects', where: { enabled: { equals: false } }, overrideAccess: false, user })).totalDocs,
  }

  const rows: RedirectRow[] = result.docs.map((d) => {
    const doc = d as unknown as {
      id: number
      from: string
      to?: { type?: string; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | null
      newUrl?: string | null
      type?: string | null
      isPattern?: boolean | null
      enabled?: boolean | null
      note?: string | null
      createdAt?: string
      position?: number | null
      hits?: number | null
      lastAccess?: string | null
    }
    // 410 (Gone): no New URL (an old target may still be stored: not shown).
    const gone = doc.type === '410'
    const ref = doc.to?.reference
    const target = ref && ref.value && typeof ref.value === 'object' ? (ref.value as { title?: string; _status?: string; deletedAt?: string | null }) : null
    const refTitle = target?.title ?? null
    // depth 1 already loaded the page / post: no extra query. Not loaded = deleted (or in the Trash).
    const targetStatus: RedirectRow['targetStatus'] =
      doc.to?.type !== 'reference' ? null : !target || target.deletedAt ? 'missing' : target._status && target._status !== 'published' ? 'draft' : null
    return {
      id: doc.id,
      from: doc.from,
      to: gone ? null : (doc.newUrl ?? doc.to?.url ?? null),
      toPage: !gone && doc.to?.type === 'reference' ? refTitle || 'a page' : null,
      targetStatus: gone ? null : targetStatus,
      code: doc.type ?? '301',
      isPattern: Boolean(doc.isPattern),
      active: doc.enabled !== false,
      note: doc.note ?? null,
      pos: Number(doc.position) || 0,
      hits: Number(doc.hits) || 0,
      lastAccess: doc.lastAccess ?? '',
    }
  })

  const perms = permissions?.collections?.redirects
  const data: RedirectsData = {
    rows,
    totalDocs: result.totalDocs,
    totalPages: Math.max(1, result.totalPages),
    query: { s, match, code, status, sort, paged },
    counts,
    canCreate: Boolean(perms?.create),
    canDelete: Boolean(perms?.delete),
    canUpdate: Boolean(perms?.update),
  }
  return <RedirectsClient data={data} menu={(props as { listMenuItems?: React.ReactNode[] }).listMenuItems} />
}
