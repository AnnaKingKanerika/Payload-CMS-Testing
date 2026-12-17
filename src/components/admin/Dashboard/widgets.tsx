import type { CollectionSlug, Payload, SanitizedPermissions, TypedUser, Where } from 'payload'

import React from 'react'

import { altProblem } from '../../../lib/admin/mediaText'
import { getLinker } from '../../../lib/site/data'
import { docPath } from '../../../lib/site/routes'
import { formatPhpDate, type DateSettings } from '../../../lib/site/siteDates'
import type { WidgetId } from './layout'
import { QuickDraftForm, type DraftItem } from './QuickDraft'

/** Content types shown on the dashboard, in sidebar order. */
const CONTENT_SLUGS = [
  'posts',
  'pages',
  'case-studies',
  'checklists',
  'data-sheets',
  'pillar-pages',
  'webinars',
] as const

export type WidgetContext = {
  payload: Payload
  user: TypedUser
  permissions: SanitizedPermissions
  adminRoute: string
  apiRoute: string
  /** Settings → General timezone and date / time formats. */
  dates: DateSettings
}

type Doc = Record<string, unknown> & { id: number | string }

const ROLE_LABELS: Record<string, string> = {
  administrator: 'Administrator',
  editor: 'Editor',
  author: 'Author',
  'seo-team': 'SEO Team',
}

// ---------- helpers ----------

const asSlug = (slug: string) => slug as CollectionSlug

const labelOf = (ctx: WidgetContext, slug: string, form: 'plural' | 'singular'): string => {
  const label = ctx.payload.collections[asSlug(slug)]?.config.labels?.[form]
  return typeof label === 'string' ? label : slug
}

const hasField = (ctx: WidgetContext, slug: string, name: string): boolean =>
  Boolean(ctx.payload.collections[asSlug(slug)]?.config.flattenedFields.some((f) => f.name === name))

const canRead = (ctx: WidgetContext, slug: string) =>
  Boolean(ctx.payload.collections[asSlug(slug)] && ctx.permissions?.collections?.[slug]?.read)

const readableContent = (ctx: WidgetContext) => CONTENT_SLUGS.filter((slug) => canRead(ctx, slug))

const listUrl = (ctx: WidgetContext, slug: string) => `${ctx.adminRoute}/collections/${slug}`
const editUrl = (ctx: WidgetContext, slug: string, id: number | string) =>
  `${listUrl(ctx, slug)}/${id}`

/** Access-aware count: users only count what they could see in the list view. */
const count = async (ctx: WidgetContext, slug: string, where?: Where): Promise<number> => {
  const { totalDocs } = await ctx.payload.count({
    collection: asSlug(slug),
    where,
    overrideAccess: false,
    user: ctx.user,
  })
  return totalDocs
}

export const timeAgo = (value: unknown): string => {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return '—'
  const seconds = Math.round((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return formatDate(date)
}

const formatDate = (value: unknown): string => {
  const date = value instanceof Date ? value : new Date(String(value))
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** "Today, 4:15 pm", "December 12, 2026, 4:15 pm": Settings → General formats and timezone. */
const formatWhen = (ctx: WidgetContext, value: unknown): string => {
  if (!value) return '—'
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return '—'
  const { timeZone, dateFormat, timeFormat } = ctx.dates
  const dayOf = (d: Date) => formatPhpDate(d, 'Y-m-d', timeZone)
  const day = dayOf(date)
  const label =
    day === dayOf(new Date()) ? 'Today' : day === dayOf(new Date(Date.now() - 86_400_000)) ? 'Yesterday' : formatPhpDate(date, dateFormat, timeZone)
  return `${label}, ${formatPhpDate(date, timeFormat, timeZone)}`
}

/** The first ten words of Lexical content, as WordPress's draft list. */
const snippetOf = (content: unknown): string => {
  const words: string[] = []
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object' || words.length > 10) return
    const n = node as { text?: unknown; children?: unknown[] }
    if (typeof n.text === 'string') words.push(...n.text.split(/\s+/).filter(Boolean))
    n.children?.forEach(walk)
  }
  walk((content as { root?: unknown } | null)?.root)
  return words.length > 10 ? `${words.slice(0, 10).join(' ')}…` : words.join(' ')
}

const titleOf = (doc: Doc) =>
  (typeof doc.title === 'string' && doc.title.trim()) || `(no title) #${String(doc.id)}`

const Empty = ({ children }: { children: React.ReactNode }) => <p className="kc-empty">{children}</p>

const StatusBadge = ({ status }: { status: unknown }) =>
  status === 'published' ? (
    <span className="kc-badge kc-badge--good">Published</span>
  ) : (
    <span className="kc-badge kc-badge--muted">Draft</span>
  )

const missing = (path: string): Where => ({
  or: [{ [path]: { exists: false } }, { [path]: { equals: '' } }],
})

/** Author display names for a set of documents, in one query. */
const authorNames = async (ctx: WidgetContext, docs: Doc[]) => {
  const ids = [...new Set(docs.map((d) => d.author).filter((a) => a != null && typeof a !== 'object'))]
  if (!ids.length) return new Map<string, string>()
  const { docs: users } = await ctx.payload.find({
    collection: 'users',
    where: { id: { in: ids as (number | string)[] } },
    depth: 0,
    limit: ids.length,
    pagination: false,
    select: { name: true, email: true },
  })
  return new Map(users.map((u) => [String(u.id), u.name || u.email]))
}

type ContentRow = Doc & { _slug: string }

/** Newest documents across all readable content types. */
const latestContent = async (
  ctx: WidgetContext,
  { limit, sort, where }: { limit: number; sort: 'createdAt' | 'updatedAt'; where?: Where },
): Promise<ContentRow[]> => {
  const perType = await Promise.all(
    readableContent(ctx).map(async (slug) => {
      const { docs } = await ctx.payload.find({
        collection: asSlug(slug),
        where,
        sort: `-${sort}`,
        limit,
        depth: 0,
        pagination: false,
        overrideAccess: false,
        user: ctx.user,
        select: {
          title: true,
          _status: true,
          createdAt: true,
          updatedAt: true,
          ...(hasField(ctx, slug, 'author') ? { author: true } : {}),
        } as Record<string, true>,
      })
      return (docs as unknown as Doc[]).map((d): ContentRow => ({ ...d, _slug: slug }))
    }),
  )
  return perType
    .flat()
    .sort((a, b) => String(b[sort]).localeCompare(String(a[sort])))
    .slice(0, limit)
}

const contentList = async (
  ctx: WidgetContext,
  rows: ContentRow[],
  dateField: 'createdAt' | 'updatedAt',
) => {
  const authors = await authorNames(ctx, rows)
  return (
    <ul className="kc-list">
      {rows.map((row) => (
        <li className="kc-list__item" key={`${row._slug}-${row.id}`}>
          <a className="kc-list__title" href={editUrl(ctx, row._slug, row.id)}>
            {titleOf(row)}
          </a>
          <div className="kc-list__meta">
            <span className="kc-pill">{labelOf(ctx, row._slug, 'singular')}</span>
            <StatusBadge status={row._status} />
            {row.author != null && authors.get(String(row.author)) && (
              <span>by {authors.get(String(row.author))}</span>
            )}
            <span title={String(row[dateField])}>
              {dateField === 'createdAt' ? 'Added' : 'Edited'} {timeAgo(row[dateField])}
            </span>
          </div>
        </li>
      ))}
    </ul>
  )
}

// ---------- widgets ----------

async function AtAGlance(ctx: WidgetContext) {
  const slugs = readableContent(ctx)
  const rows = await Promise.all(
    slugs.map(async (slug) => {
      const [total, published] = await Promise.all([
        count(ctx, slug),
        count(ctx, slug, { _status: { equals: 'published' } }),
      ])
      return { slug, total, published }
    }),
  )
  const extras = await Promise.all(
    (['media', 'users'] as const)
      .filter((slug) => canRead(ctx, slug))
      .map(async (slug) => ({ slug, total: await count(ctx, slug) })),
  )
  if (!rows.length && !extras.length) return <Empty>You do not have access to any content yet.</Empty>
  return (
    <div className="kc-glance">
      {rows.map(({ slug, total, published }) => (
        <a className="kc-glance__tile" href={listUrl(ctx, slug)} key={slug}>
          <span className="kc-glance__count">{total.toLocaleString('en-US')}</span>
          <span className="kc-glance__label">{labelOf(ctx, slug, 'plural')}</span>
          <span className="kc-glance__sub">
            {published.toLocaleString('en-US')} published · {(total - published).toLocaleString('en-US')} draft
          </span>
        </a>
      ))}
      {extras.map(({ slug, total }) => (
        <a className="kc-glance__tile kc-glance__tile--muted" href={listUrl(ctx, slug)} key={slug}>
          <span className="kc-glance__count">{total.toLocaleString('en-US')}</span>
          <span className="kc-glance__label">{labelOf(ctx, slug, 'plural')}</span>
        </a>
      ))}
    </div>
  )
}

/**
 * WordPress's Activity box: "Recently Published" and, instead of comments, "Recently Edited"
 * (who saved what last, autosaves and drafts included, from the revisions).
 * Two small queries per content type, read with the user's own access.
 */
async function Activity(ctx: WidgetContext) {
  const slugs = readableContent(ctx)
  if (!slugs.length) return <Empty>You do not have access to any content yet.</Empty>
  const userAccess = { depth: 0, pagination: false, overrideAccess: false, user: ctx.user } as const

  const [published, edited, linker] = await Promise.all([
    Promise.all(
      slugs.map(async (slug) => {
        const fields = ['title', 'slug', 'path', 'publishedAt', 'createdAt', 'author', 'categories'].filter(
          (f) => f === 'createdAt' || hasField(ctx, slug, f),
        )
        const { docs } = await ctx.payload.find({
          collection: asSlug(slug),
          where: { _status: { equals: 'published' } },
          sort: '-publishedAt',
          limit: 5,
          select: Object.fromEntries(fields.map((f) => [f, true])),
          ...userAccess,
        })
        return (docs as unknown as Doc[]).map((d): ContentRow => ({ ...d, _slug: slug }))
      }),
    ).then((rows) =>
      rows
        .flat()
        .sort((a, b) => String(b.publishedAt ?? b.createdAt).localeCompare(String(a.publishedAt ?? a.createdAt)))
        .slice(0, 5),
    ),
    Promise.all(
      slugs.map(async (slug) => {
        const trash = Boolean(ctx.payload.collections[asSlug(slug)]?.config.trash)
        // latest: one row per document, its newest save.
        const { docs } = await ctx.payload.findVersions({
          collection: asSlug(slug),
          where: { latest: { equals: true } },
          sort: '-updatedAt',
          limit: 6,
          select: {
            parent: true,
            updatedAt: true,
            version: { title: true, editedBy: true, editedById: true, _status: true, ...(trash ? { deletedAt: true } : {}) },
          } as never,
          ...userAccess,
        })
        return (docs as unknown as { parent: unknown; updatedAt: string; version?: Record<string, unknown> }[])
          .filter((v) => !v.version?.deletedAt)
          .map((v) => {
            const id = (v.parent && typeof v.parent === 'object' ? (v.parent as Doc).id : v.parent) as number | string
            return { id, v }
          })
          .map(({ id, v }) => ({
            slug,
            id,
            at: v.updatedAt,
            title: titleOf({ id, title: v.version?.title }),
            status: v.version?._status,
            by: v.version?.editedBy as string | undefined,
            byMe: v.version?.editedById != null && String(v.version.editedById) === String(ctx.user.id),
          }))
      }),
    ).then((rows) =>
      rows
        .flat()
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 6),
    ),
    getLinker().catch(() => null),
  ])

  return (
    <div className="kc-activity">
      <h3 className="kc-section-head__title">Recently Published</h3>
      {published.length ? (
        <ul className="kc-list">
          {published.map((row) => (
            <li className="kc-list__item" key={`${row._slug}-${row.id}`}>
              <a className="kc-list__title" href={editUrl(ctx, row._slug, row.id)}>
                {titleOf(row)}
              </a>
              <div className="kc-list__meta">
                <span className="kc-pill">{labelOf(ctx, row._slug, 'singular')}</span>
                <span title={String(row.publishedAt ?? '')}>{formatWhen(ctx, row.publishedAt ?? row.createdAt)}</span>
                {linker && (
                  <a href={docPath(linker, row._slug, row as Parameters<typeof docPath>[2])} rel="noopener" target="_blank">
                    View
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Nothing published yet.</Empty>
      )}

      <h3 className="kc-section-head__title kc-section-head__title--spaced">Recently Edited by the Team</h3>
      {edited.length ? (
        <ul className="kc-list">
          {edited.map((e) => (
            <li className="kc-list__item" key={`${e.slug}-${e.id}`}>
              <a className="kc-list__title" href={editUrl(ctx, e.slug, e.id)}>
                {e.title}
              </a>
              <div className="kc-list__meta">
                <span className="kc-pill">{labelOf(ctx, e.slug, 'singular')}</span>
                <StatusBadge status={e.status} />
                <span>{e.byMe ? 'by you' : e.by ? `by ${e.by}` : 'by someone (not recorded)'}</span>
                <span title={e.at}>{formatWhen(ctx, e.at)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>No edits yet.</Empty>
      )}
    </div>
  )
}

/** WordPress's Quick Draft: a draft post for the current user, saved through the REST API (QuickDraft.tsx). */
async function QuickDraft(ctx: WidgetContext) {
  if (!ctx.payload.collections.posts || !ctx.permissions?.collections?.posts?.create) {
    return <Empty>Your role cannot create posts.</Empty>
  }
  const { docs } = await ctx.payload.find({
    collection: 'posts',
    where: { and: [{ author: { equals: ctx.user.id } }, { _status: { equals: 'draft' } }] },
    sort: '-updatedAt',
    limit: 5,
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user: ctx.user,
    select: { title: true, updatedAt: true, content: true },
  })
  const drafts: DraftItem[] = (docs as unknown as Doc[]).map((d) => ({
    id: d.id,
    title: titleOf(d),
    editUrl: editUrl(ctx, 'posts', d.id),
    when: formatWhen(ctx, d.updatedAt),
    snippet: snippetOf(d.content),
  }))
  return <QuickDraftForm adminRoute={ctx.adminRoute} apiRoute={ctx.apiRoute} initialDrafts={drafts} userId={ctx.user.id} />
}

async function QuickActions(ctx: WidgetContext) {
  const creatable = [...CONTENT_SLUGS, 'media'].filter(
    (slug) => ctx.payload.collections[asSlug(slug)] && ctx.permissions?.collections?.[slug]?.create,
  )
  if (!creatable.length) return <Empty>You cannot create content with your role.</Empty>
  return (
    <div className="kc-actions">
      {creatable.map((slug) => (
        <a className="kc-actions__btn" href={`${listUrl(ctx, slug)}/create`} key={slug}>
          <span aria-hidden="true">+</span> {slug === 'media' ? 'Upload Media' : `New ${labelOf(ctx, slug, 'singular')}`}
        </a>
      ))}
    </div>
  )
}

async function RecentContent(ctx: WidgetContext) {
  const rows = await latestContent(ctx, { limit: 8, sort: 'createdAt' })
  if (!rows.length) return <Empty>No content yet.</Empty>
  return contentList(ctx, rows, 'createdAt')
}

async function RecentDrafts(ctx: WidgetContext) {
  const rows = await latestContent(ctx, {
    limit: 6,
    sort: 'updatedAt',
    where: { _status: { equals: 'draft' } },
  })
  if (!rows.length) return <Empty>No unpublished drafts. Nice and tidy.</Empty>
  return contentList(ctx, rows, 'updatedAt')
}

async function UpcomingWebinars(ctx: WidgetContext) {
  if (!canRead(ctx, 'webinars')) return <Empty>You do not have access to webinars.</Empty>
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const { docs } = await ctx.payload.find({
    collection: 'webinars',
    where: { webinar_date: { greater_than_equal: startOfToday.toISOString() } },
    sort: 'webinar_date',
    limit: 5,
    depth: 0,
    pagination: false,
    overrideAccess: false,
    user: ctx.user,
    select: { title: true, webinar_date: true, time_zone: true, _status: true },
  })
  if (!docs.length) {
    return (
      <Empty>
        No upcoming webinars. <a href={`${listUrl(ctx, 'webinars')}/create`}>Add a webinar</a>
      </Empty>
    )
  }
  return (
    <ul className="kc-list">
      {(docs as unknown as Doc[]).map((doc) => (
        <li className="kc-list__item kc-list__item--dated" key={String(doc.id)}>
          <span className="kc-date">
            <span className="kc-date__month">
              {new Date(String(doc.webinar_date)).toLocaleDateString('en-US', { month: 'short' })}
            </span>
            <span className="kc-date__day">{new Date(String(doc.webinar_date)).getDate()}</span>
          </span>
          <div>
            <a className="kc-list__title" href={editUrl(ctx, 'webinars', doc.id)}>
              {titleOf(doc)}
            </a>
            <div className="kc-list__meta">
              <StatusBadge status={doc._status} />
              <span>{formatDate(doc.webinar_date)}</span>
              {typeof doc.time_zone === 'string' && doc.time_zone && <span>{doc.time_zone}</span>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

async function SeoOverview(ctx: WidgetContext) {
  const slugs = readableContent(ctx)
  const published: Where = { _status: { equals: 'published' } }
  const rows = await Promise.all(
    slugs.map(async (slug) => {
      const [total, noTitle, noDescription, noKeyphrase, noindex] = await Promise.all([
        count(ctx, slug, published),
        count(ctx, slug, { and: [published, missing('meta.title')] }),
        count(ctx, slug, { and: [published, missing('meta.description')] }),
        count(ctx, slug, { and: [published, missing('meta.focusKeyphrase')] }),
        count(ctx, slug, { and: [published, { 'meta.robots.noindex': { equals: true } }] }),
      ])
      return { slug, total, noTitle, noDescription, noKeyphrase, noindex }
    }),
  )
  const cell = (n: number) => (
    <td className={n > 0 ? 'kc-num kc-num--warn' : 'kc-num kc-num--good'}>{n.toLocaleString('en-US')}</td>
  )
  return (
    <>
      <p className="kc-note">Published documents missing SEO metadata (SEO tab).</p>
      <div className="kc-table-wrap">
        <table className="kc-table">
          <thead>
            <tr>
              <th>Type</th>
              <th className="kc-num">Published</th>
              <th className="kc-num">No title</th>
              <th className="kc-num">No description</th>
              <th className="kc-num">No keyphrase</th>
              <th className="kc-num">noindex</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td>
                  <a href={listUrl(ctx, r.slug)}>{labelOf(ctx, r.slug, 'plural')}</a>
                </td>
                <td className="kc-num">{r.total.toLocaleString('en-US')}</td>
                {cell(r.noTitle)}
                {cell(r.noDescription)}
                {cell(r.noKeyphrase)}
                <td className="kc-num">{r.noindex.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

type Check = {
  label: string
  status: 'bad' | 'good' | 'info' | 'warn'
  detail: React.ReactNode
}

async function SiteHealth(ctx: WidgetContext) {
  const checks: Check[] = []

  // Database round trip.
  const started = performance.now()
  try {
    await ctx.payload.count({ collection: 'users' })
    const ms = Math.round(performance.now() - started)
    checks.push({
      label: 'Database connection',
      status: ms < 500 ? 'good' : 'warn',
      detail: `Connected · ${ms} ms query time`,
    })
  } catch {
    checks.push({ label: 'Database connection', status: 'bad', detail: 'The database did not respond.' })
  }

  const secret = process.env.PAYLOAD_SECRET ?? ''
  checks.push({
    label: 'Payload secret',
    status: !secret ? 'bad' : secret.length < 32 ? 'warn' : 'good',
    detail: !secret
      ? 'PAYLOAD_SECRET is not set.'
      : secret.length < 32
        ? 'PAYLOAD_SECRET is shorter than 32 characters.'
        : 'Set and strong enough.',
  })

  // Settings > General "Discourage search engines": a reminder while it is on, as WordPress shows.
  const general = (await ctx.payload.findGlobal({ slug: 'general-settings' as never, depth: 0 }).catch(() => null)) as {
    discourageSearchEngines?: boolean | null
  } | null
  checks.push(
    general?.discourageSearchEngines
      ? {
          label: 'Search engine visibility',
          status: 'warn',
          detail: (
            <>
              Search engines are discouraged from indexing this site (robots.txt, noindex). Untick it in{' '}
              <a href="/admin/globals/general-settings">Settings → General</a> when the site goes live.
            </>
          ),
        }
      : { label: 'Search engine visibility', status: 'good', detail: 'Search engines may index this site.' },
  )

  const [imagesWithoutAlt, lockedUsers, redirects] = await Promise.all([
    // Images whose alt text could not be saved today (empty, a file name, "Untitled (1200 x 600 px)"…):
    // the same rule as an upload or save (altProblem).
    ctx.payload
      .find({
        collection: 'media',
        where: { mimeType: { contains: 'image/' } },
        depth: 0,
        limit: 0,
        pagination: false,
        select: { alt: true, filename: true },
      })
      .then((r) => (r.docs as unknown as { alt?: string | null; filename?: string | null }[]).filter((d) => altProblem(d.alt, d.filename)).length)
      .catch(() => null),
    ctx.payload
      .count({ collection: 'users', where: { lockUntil: { greater_than: new Date().toISOString() } } })
      .then((r) => r.totalDocs)
      .catch(() => null),
    ctx.payload.collections[asSlug('redirects')]
      ? ctx.payload
          .count({ collection: asSlug('redirects') })
          .then((r) => r.totalDocs)
          .catch(() => null)
      : Promise.resolve(null),
  ])

  if (imagesWithoutAlt !== null) {
    checks.push({
      label: 'Image alt text',
      status: imagesWithoutAlt === 0 ? 'good' : 'warn',
      detail:
        imagesWithoutAlt === 0 ? (
          'All images have descriptive alt text.'
        ) : (
          <>
            <a href={listUrl(ctx, 'media')}>{imagesWithoutAlt.toLocaleString('en-US')} images</a> have missing alt text, or a file name
            or “Untitled (1200 x 600 px)” as alt text. Describe what each image shows.
          </>
        ),
    })
  }
  if (lockedUsers !== null) {
    checks.push({
      label: 'Locked accounts',
      status: lockedUsers === 0 ? 'good' : 'warn',
      detail:
        lockedUsers === 0
          ? 'No accounts locked by failed logins.'
          : `${lockedUsers} account${lockedUsers === 1 ? ' is' : 's are'} locked after failed logins.`,
    })
  }
  if (redirects !== null) {
    checks.push({
      label: 'Redirects',
      status: 'info',
      detail: <a href={listUrl(ctx, 'redirects')}>{redirects.toLocaleString('en-US')} redirect rules</a>,
    })
  }

  const uptimeHours = process.uptime() / 3600
  checks.push({
    label: 'Server',
    status: 'info',
    detail: `Node ${process.version} · ${process.env.NODE_ENV ?? 'unknown'} · up ${
      uptimeHours < 1 ? `${Math.round(uptimeHours * 60)} min` : `${uptimeHours.toFixed(1)} h`
    } · ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB memory`,
  })

  const overall = checks.some((c) => c.status === 'bad')
    ? { status: 'bad', text: 'Critical issues' }
    : checks.some((c) => c.status === 'warn')
      ? { status: 'warn', text: 'Should be improved' }
      : { status: 'good', text: 'Good' }

  return (
    <div className="kc-health">
      <div className={`kc-health__summary kc-health__summary--${overall.status}`}>
        <span className="kc-health__ring" aria-hidden="true" />
        <span>
          Site health: <strong>{overall.text}</strong>
        </span>
      </div>
      <ul className="kc-checks">
        {checks.map((check) => (
          <li className="kc-checks__item" key={check.label}>
            <span className={`kc-dot kc-dot--${check.status}`} aria-label={check.status} role="img" />
            <div>
              <div className="kc-checks__label">{check.label}</div>
              <div className="kc-checks__detail">{check.detail}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

async function RecentLogins(ctx: WidgetContext) {
  const { docs } = await ctx.payload.find({
    collection: 'users',
    depth: 0,
    limit: 200,
    pagination: false,
    sort: '-lastLoginAt',
    overrideAccess: false,
    user: ctx.user,
  })
  const now = Date.now()
  const rows = (docs as unknown as Array<Doc & { sessions?: { createdAt?: string; expiresAt?: string }[] }>)
    .map((u) => {
      const sessionTimes = (u.sessions ?? []).map((s) => s.createdAt).filter(Boolean) as string[]
      const times = [u.lastLoginAt as string | undefined, ...sessionTimes].filter(Boolean) as string[]
      const last = times.sort().at(-1)
      const active = (u.sessions ?? []).some((s) => s.expiresAt && new Date(s.expiresAt).getTime() > now)
      return { user: u, last, active }
    })
    .filter((r) => r.last)
    .sort((a, b) => String(b.last).localeCompare(String(a.last)))
    .slice(0, 8)

  if (!rows.length) return <Empty>No logins recorded yet. Logins are tracked from now on.</Empty>
  return (
    <ul className="kc-list">
      {rows.map(({ user, last, active }) => {
        const name = (user.name as string) || (user.email as string)
        const initials = name
          .split(/[\s@.]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase())
          .join('')
        return (
          <li className="kc-list__item kc-list__item--user" key={String(user.id)}>
            <span className="kc-avatar" aria-hidden="true">
              {initials}
              {active && <span className="kc-avatar__online" title="Active session" />}
            </span>
            <div>
              <a className="kc-list__title" href={editUrl(ctx, 'users', user.id)}>
                {name}
              </a>
              <div className="kc-list__meta">
                <span className="kc-pill">{ROLE_LABELS[String(user.role)] ?? 'No role'}</span>
                <span title={last}>Logged in {timeAgo(last)}</span>
                {active && <span className="kc-online-text">Active session</span>}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const renderers: Record<WidgetId, (ctx: WidgetContext) => Promise<React.ReactNode>> = {
  'at-a-glance': AtAGlance,
  activity: Activity,
  'quick-draft': QuickDraft,
  'quick-actions': QuickActions,
  'recent-content': RecentContent,
  'recent-drafts': RecentDrafts,
  'upcoming-webinars': UpcomingWebinars,
  'seo-overview': SeoOverview,
  'site-health': SiteHealth,
  'recent-logins': RecentLogins,
}

/** Renders one box's content; a failing box shows an error instead of breaking the dashboard. */
export async function renderWidget(id: WidgetId, ctx: WidgetContext): Promise<React.ReactNode> {
  try {
    return await renderers[id](ctx)
  } catch (err) {
    ctx.payload.logger.error({ err, msg: `Dashboard widget "${id}" failed` })
    return <Empty>This box could not be loaded. Check the server log for details.</Empty>
  }
}
