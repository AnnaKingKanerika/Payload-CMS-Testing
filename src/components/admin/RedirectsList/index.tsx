import type { ListViewServerProps, Where } from 'payload'

import React from 'react'

import { RedirectsClient, type RedirectRow, type RedirectsData } from './RedirectsClient'

const PER_PAGE = 25
const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined

/**
 * Plugins → Redirects, laid out like WordPress's Redirection plugin: search, bulk delete, filters
 * (match type, code), and per row the Old URL with the New URL below it, Match Type, Action Type and
 * Code. Queries run with the logged-in user's access.
 */
export async function RedirectsList(props: ListViewServerProps) {
  const { payload, searchParams, user, permissions } = props
  const q = (searchParams ?? {}) as Record<string, unknown>
  const s = (one(q.s) ?? '').trim()
  const match = one(q.match) === 'url' || one(q.match) === 'regex' ? one(q.match)! : 'all'
  const code = one(q.code) === '301' || one(q.code) === '302' ? one(q.code)! : 'all'
  const SORTS = ['from', 'position', 'hits', 'lastAccess', 'createdAt']
  const sort = SORTS.flatMap((k) => [k, `-${k}`]).includes(one(q.sort) ?? '') ? one(q.sort)! : '-createdAt'
  const paged = Math.max(1, Number(one(q.paged)) || 1)

  const and: Where[] = []
  if (s) and.push({ or: [{ from: { like: s } }, { 'to.url': { like: s } }, { note: { like: s } }] })
  if (match === 'regex') and.push({ isPattern: { equals: true } })
  if (match === 'url') and.push({ isPattern: { not_equals: true } })
  if (code !== 'all') and.push({ type: { equals: code } })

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
  }

  const rows: RedirectRow[] = result.docs.map((d) => {
    const doc = d as unknown as {
      id: number
      from: string
      to?: { type?: string; url?: string | null; reference?: { relationTo?: string; value?: unknown } | null } | null
      newUrl?: string | null
      type?: string | null
      isPattern?: boolean | null
      note?: string | null
      createdAt?: string
      position?: number | null
      hits?: number | null
      lastAccess?: string | null
    }
    const ref = doc.to?.reference
    const refTitle = ref && typeof ref.value === 'object' ? ((ref.value as { title?: string }).title ?? null) : null
    return {
      id: doc.id,
      from: doc.from,
      to: doc.newUrl ?? doc.to?.url ?? null,
      toPage: doc.to?.type === 'reference' ? refTitle || 'a page' : null,
      code: doc.type ?? '301',
      isPattern: Boolean(doc.isPattern),
      note: doc.note ?? null,
      pos: Number(doc.position) || 0,
      hits: Number(doc.hits) || 0,
      lastAccess: doc.lastAccess ? new Date(doc.lastAccess).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '',
    }
  })

  const perms = permissions?.collections?.redirects
  const data: RedirectsData = {
    rows,
    totalDocs: result.totalDocs,
    totalPages: Math.max(1, result.totalPages),
    query: { s, match, code, sort, paged },
    counts,
    canCreate: Boolean(perms?.create),
    canDelete: Boolean(perms?.delete),
  }
  return <RedirectsClient data={data} menu={(props as { listMenuItems?: React.ReactNode[] }).listMenuItems} />
}
