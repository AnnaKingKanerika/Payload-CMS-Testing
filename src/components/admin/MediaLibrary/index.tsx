import type { ListViewServerProps, Where } from 'payload'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { canBypass, MEDIA_SETTINGS_SLUG, summariseLimits, type MediaSettingsDoc } from '../../../lib/admin/uploadLimits'
import { MediaClient } from './MediaClient'
import { filtersToWhere, PAGE_SIZE, parseFilters, toMediaItem, type MediaData } from './shared'
import './index.scss'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/**
 * WordPress-style Media Library: grid of thumbnails (or a list), type and month filters,
 * search, bulk select + delete, drag-and-drop upload and "Load more".
 */
export async function MediaLibrary(props: ListViewServerProps) {
  const { collectionConfig, payload, permissions, searchParams, user } = props
  const slug = collectionConfig.slug
  const adminRoute = payload.config.routes.admin
  const filters = parseFilters(searchParams)
  const perms = permissions?.collections?.[slug]
  const access = { overrideAccess: false, user } as const

  const [result, dates, settings] = await Promise.all([
    payload.find({
      collection: slug,
      where: filtersToWhere(filters) as Where,
      // depth 1: the "Uploaded by" user name for Attachment details.
      depth: 1,
      limit: PAGE_SIZE,
      page: 1,
      sort: '-createdAt',
      ...access,
    }),
    payload.find({
      collection: slug,
      depth: 0,
      limit: 0,
      pagination: false,
      select: { createdAt: true },
      ...access,
    }),
    payload
      .findGlobal({ slug: MEDIA_SETTINGS_SLUG, depth: 0, overrideAccess: true })
      .catch(() => null) as Promise<MediaSettingsDoc | null>,
  ])

  // "All dates": months that have uploads, newest first.
  const monthSet = new Set<string>()
  for (const d of dates.docs as { createdAt?: string }[]) {
    if (d.createdAt) monthSet.add(d.createdAt.slice(0, 7).replace('-', ''))
  }
  const months = [...monthSet]
    .sort()
    .reverse()
    .map((v) => ({ value: v, label: `${MONTHS[Number(v.slice(4)) - 1]} ${v.slice(0, 4)}` }))

  const data: MediaData = {
    baseHref: formatAdminURL({ adminRoute, path: `/collections/${slug}` }),
    editBase: formatAdminURL({ adminRoute, path: `/collections/${slug}` }),
    usersBase: formatAdminURL({ adminRoute, path: '/collections/users' }),
    filters,
    items: (result.docs as Parameters<typeof toMediaItem>[0][]).map(toMediaItem),
    totalDocs: result.totalDocs,
    hasMore: result.hasNextPage,
    months,
    canCreate: Boolean(perms?.create),
    canDelete: Boolean(perms?.delete),
    canUpdate: Boolean(perms?.update),
    limits: summariseLimits(settings),
    bypassLimits: canBypass(settings, user as { id?: number | string; role?: string | null } | null),
  }

  return <MediaClient data={data} />
}
