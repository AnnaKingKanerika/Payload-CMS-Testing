import type { AdminViewServerProps, SanitizedPermissions, TypedUser } from 'payload'

import { Gutter } from '@payloadcms/ui'
import React from 'react'

import type { Role } from '../../../access'
import { GENERAL_SETTINGS_SLUG } from '../../../lib/loginGate'
import { toDateSettings } from '../../../lib/site/siteDates'
import { DashboardClient } from './DashboardClient'
import { DASHBOARD_PREF_KEY, normalizeLayout, widgetsForRole, type WidgetId } from './layout'
import { renderWidget } from './widgets'
import './index.scss'

/**
 * WordPress-style dashboard: draggable boxes in columns, with per-user Screen Options.
 * Collections are not listed here; they live in the sidebar.
 */
export async function Dashboard(props: AdminViewServerProps) {
  const { req, permissions } = props.initPageResult
  const { payload } = req
  const user = req.user as (TypedUser & { name?: string | null; role?: Role | null }) | null
  if (!user) return null

  const available = widgetsForRole(user.role)

  let saved: unknown = null
  // Settings → General timezone and date / time formats, for the dates the boxes show.
  const general = payload.findGlobal({ slug: GENERAL_SETTINGS_SLUG, depth: 0, overrideAccess: true }).catch(() => null)
  try {
    const { docs } = await payload.find({
      collection: 'payload-preferences',
      depth: 0,
      limit: 1,
      pagination: false,
      where: {
        and: [
          { key: { equals: DASHBOARD_PREF_KEY } },
          { 'user.relationTo': { equals: user.collection } },
          { 'user.value': { equals: user.id } },
        ],
      },
    })
    saved = docs[0]?.value ?? null
  } catch {
    // Fall back to the default layout.
  }

  const layout = normalizeLayout(
    saved,
    available.map((w) => w.id),
  )

  // Only boxes the user shows are rendered, so hidden boxes cost no queries.
  const ctx = {
    payload,
    user,
    permissions: permissions as SanitizedPermissions,
    adminRoute: payload.config.routes.admin,
    apiRoute: payload.config.routes.api,
    dates: toDateSettings(await general),
  }
  const visible = available.filter((w) => !layout.hidden.includes(w.id))
  const rendered = await Promise.all(
    visible.map(async (w) => [w.id, await renderWidget(w.id as WidgetId, ctx)] as const),
  )

  return (
    <Gutter className="kc-dashboard">
      <DashboardClient
        available={available}
        content={Object.fromEntries(rendered)}
        initialLayout={layout}
        userName={user.name || user.email || ''}
      />
    </Gutter>
  )
}
