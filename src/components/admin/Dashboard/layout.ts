/** Dashboard boxes and per-user layout, shared by the server view and the client grid. */

import type { Role } from '../../../access'

export const DASHBOARD_PREF_KEY = 'kanerika-dashboard'
export const MAX_COLUMNS = 4

export type WidgetId =
  | 'at-a-glance'
  | 'activity'
  | 'quick-draft'
  | 'quick-actions'
  | 'recent-content'
  | 'recent-drafts'
  | 'upcoming-webinars'
  | 'seo-overview'
  | 'site-health'
  | 'recent-logins'

export type WidgetMeta = {
  id: WidgetId
  title: string
  description: string
  /** Roles that can turn the box on. Omitted: everyone. */
  roles?: Role[]
}

export const widgetCatalog: WidgetMeta[] = [
  { id: 'at-a-glance', title: 'At a Glance', description: 'Content counts by type and status.' },
  {
    id: 'activity',
    title: 'Activity',
    description: 'Recently published content and the team\'s latest edits.',
  },
  { id: 'quick-draft', title: 'Quick Draft', description: 'Save a post draft from the dashboard.' },
  { id: 'quick-actions', title: 'Quick Actions', description: 'Shortcuts to create new content.' },
  {
    id: 'recent-content',
    title: 'Recently Added',
    description: 'The newest posts, pages and other content.',
  },
  { id: 'recent-drafts', title: 'Recent Drafts', description: 'Unpublished drafts, newest first.' },
  {
    id: 'upcoming-webinars',
    title: 'Upcoming Webinars',
    description: 'Webinars scheduled from today on.',
  },
  {
    id: 'seo-overview',
    title: 'SEO Overview',
    description: 'Published content missing SEO metadata.',
    roles: ['administrator', 'editor', 'seo-team'],
  },
  {
    id: 'site-health',
    title: 'Site Health',
    description: 'Database, configuration and content checks.',
    roles: ['administrator'],
  },
  {
    id: 'recent-logins',
    title: 'Recently Logged In',
    description: 'Who signed in to the CMS most recently.',
    roles: ['administrator', 'editor'],
  },
]

export const widgetsForRole = (role: Role | null | undefined): WidgetMeta[] =>
  widgetCatalog.filter((w) => !w.roles || (role ? w.roles.includes(role) : false))

export type DashboardLayout = {
  columnCount: number
  /** Box ids per column, top to bottom. Hidden boxes keep their place. */
  columns: string[][]
  hidden: string[]
  collapsed: string[]
}

const DEFAULT_COLUMNS: WidgetId[][] = [
  ['at-a-glance', 'activity', 'recent-content', 'recent-drafts'],
  ['quick-draft', 'site-health', 'recent-logins', 'quick-actions'],
  ['seo-overview', 'upcoming-webinars'],
]

export const defaultLayout = (): DashboardLayout => ({
  columnCount: 3,
  columns: DEFAULT_COLUMNS.map((c) => [...c]),
  hidden: [],
  collapsed: [],
})

/**
 * Makes a saved layout safe to render: drops boxes the user may not see, adds new boxes,
 * and fits the columns to columnCount (extra columns merge into the last one).
 */
export const normalizeLayout = (saved: unknown, allowed: string[]): DashboardLayout => {
  const base = defaultLayout()
  const input = (saved && typeof saved === 'object' ? saved : {}) as Partial<DashboardLayout>
  const allowedSet = new Set(allowed)

  const columnCount = Math.min(
    MAX_COLUMNS,
    Math.max(1, Number.isInteger(input.columnCount) ? Number(input.columnCount) : base.columnCount),
  )

  const seen = new Set<string>()
  const source = Array.isArray(input.columns) ? input.columns : base.columns
  let columns = source.map((col) =>
    (Array.isArray(col) ? col : []).filter((id) => {
      if (typeof id !== 'string' || !allowedSet.has(id) || seen.has(id)) return false
      seen.add(id)
      return true
    }),
  )

  if (columns.length > columnCount) {
    const extra = columns.slice(columnCount).flat()
    columns = columns.slice(0, columnCount)
    columns[columnCount - 1].push(...extra)
  }
  while (columns.length < columnCount) columns.push([])

  // Boxes the user has never placed (new boxes, or first visit): default column, else shortest.
  for (const id of allowed) {
    if (seen.has(id)) continue
    const defaultCol = base.columns.findIndex((c) => c.includes(id))
    const target =
      defaultCol >= 0 && defaultCol < columnCount
        ? defaultCol
        : columns.reduce((best, col, i) => (col.length < columns[best].length ? i : best), 0)
    columns[target].push(id)
    seen.add(id)
  }

  const clean = (list: unknown) =>
    Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string' && allowedSet.has(id)) : []

  return { columnCount, columns, hidden: clean(input.hidden), collapsed: clean(input.collapsed) }
}

export const setColumnCount = (layout: DashboardLayout, count: number): DashboardLayout =>
  normalizeLayout({ ...layout, columnCount: count }, layout.columns.flat())
