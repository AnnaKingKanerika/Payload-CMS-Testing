import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { previewURL } from '@/lib/site/routes'

/** Slug of the shared Get Started form container (GET_STARTED_CONTAINER in src/sections/RenderSections.tsx). */
const GET_STARTED_CONTAINER = 'get-started-form'

/**
 * A form's edit screen, sidebar "Pages with this form" (src/components/admin/FormPages):
 * GET ?id=<form id> → where the form is placed and which pages its submissions came from.
 *   placed:    content whose text holds the form: an Elementor form with the form's name (the
 *              imported pages, reusable templates) or a Form block set to it.
 *   submitted: the pages its submissions were sent from (also covers forms built into page
 *              layouts, e.g. the Get Started form on case studies), most submissions first.
 * Logged-in users only. Read-only.
 */

/** Content types with a content field to look in: [collection slug, table, content column, label]. */
const SOURCES = [
  ['pages', 'pages', 'content', 'Page'],
  ['posts', 'posts', 'content', 'Post'],
  ['case-studies', 'case_studies', 'content', 'Case study'],
  ['checklists', 'checklists', 'content', 'Checklist'],
  ['data-sheets', 'data_sheets', 'content', 'Datasheet'],
  ['pillar-pages', 'pillar_pages', 'content', 'Pillar page'],
  ['webinars', 'webinars', 'content', 'Webinar'],
  ['reuse-templates', 'reuse_templates', 'block_content', 'Reusable template'],
] as const

const htmlAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#039;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** How a string looks inside a jsonb value printed as text (quotes and backslashes escaped). */
const inJsonText = (s: string) => JSON.stringify(s).slice(1, -1)

type Row = Record<string, unknown>
type Exec = { execute: (q: unknown) => Promise<{ rows: Row[] }> }

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const params = new URL(request.url).searchParams
  const id = Number(params.get('id'))
  // Submissions date filter (sidebar): from / to as YYYY-MM-DD, both optional.
  const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
  const from = day(params.get('from'))
  const to = day(params.get('to'))
  if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'Missing form id' }, { status: 400 })

  const form = (await payload.findByID({ collection: 'forms', id, depth: 0, overrideAccess: true }).catch(() => null)) as { title?: string } | null
  if (!form?.title) return Response.json({ error: 'Form not found' }, { status: 404 })
  const title = form.title
  const db = (payload.db as unknown as { drizzle: Exec }).drizzle

  // The Elementor form tag carries the form's name: name="<title>" (HTML-escaped), as jsonb text.
  const needles = [...new Set([`name="${htmlAttr(title)}"`, `name="${title}"`].map(inJsonText))]
  const blockPath = 'lax $.** ? (@.blockType == "form" && @.form == $id)'

  const placed: { collection: string; type: string; id: number; title: string; status: string | null; how: string; view: string | null; edit: string }[] = []
  for (const [collection, table, column, type] of SOURCES) {
    const t = sql.raw(`"${table}"`)
    const c = sql.raw(`"${column}"`)
    const status = sql.raw('"_status"')
    const byName = sql.join(
      needles.map((n) => sql`position(${n} in ${c}::text) > 0`),
      sql` or `,
    )
    const byBlock = sql`(${c}::text like '%"blockType": "form"%' and jsonb_path_exists(${c}, ${blockPath}::jsonpath, jsonb_build_object('id', ${id}::int)))`
    const { rows } = await db
      .execute(
        sql`select id, title, ${status} as status, (${byName}) as by_name from ${t} where ${c} is not null and ((${byName}) or ${byBlock}) order by title limit 200`,
      )
      .catch((e: unknown) => {
        payload.logger.warn({ msg: `form-usage: ${table} not searched`, err: e instanceof Error ? e.message : String(e) })
        return { rows: [] as Row[] }
      })
    for (const r of rows) {
      placed.push({
        collection,
        type,
        id: Number(r.id),
        title: String(r.title ?? `#${r.id}`),
        status: (r.status as string | null) ?? null,
        how: r.by_name ? 'Form in the page layout' : 'Form block',
        view: collection === 'reuse-templates' ? null : previewURL(collection, Number(r.id)),
        edit: `/admin/collections/${collection}/${r.id}`,
      })
    }
  }

  const seen = new Set(placed.map((p) => `${p.collection}-${p.id}`))
  const add = (p: (typeof placed)[number]) => {
    const key = `${p.collection}-${p.id}`
    if (seen.has(key)) return
    seen.add(key)
    placed.push(p)
  }

  // Reusable Containers holding this form (e.g. the "Get Started Form" container): the container,
  // and for the Get Started one every template and page that shows it.
  const { rows: containers } = await db
    .execute(sql`select rc.id, rc.title, rc.slug from rc join rc_blocks_contact_section s on s._parent_id = rc.id where s.form_name = ${title} group by rc.id, rc.title, rc.slug`)
    .catch(() => ({ rows: [] as Row[] }))
  const templateIds: { id: number; title: string; wp: number | null }[] = placed
    .filter((p) => p.collection === 'reuse-templates')
    .map((p) => ({ id: p.id, title: p.title, wp: null }))
  // Reusable blocks (Reuse Templates) built from sections holding this form, e.g. "Get Started form".
  const { rows: sectionTemplates } = await db
    .execute(
      sql`select t.id, t.title, t.block_elementor_wp_id as wp from reuse_templates t join rt_contact s on s._parent_id = t.id where s.form_name = ${title} group by t.id, t.title, t.block_elementor_wp_id`,
    )
    .catch(() => ({ rows: [] as Row[] }))
  for (const t of sectionTemplates) {
    add({ collection: 'reuse-templates', type: 'Reusable block', id: Number(t.id), title: String(t.title), status: null, how: 'Form in its sections', view: null, edit: `/admin/collections/reuse-templates/${t.id}` })
  }
  // The Get Started form (the container, or the Reusable block that replaces it) is shown by every
  // template and page listed below.
  const getStarted = containers.some((c) => c.slug === GET_STARTED_CONTAINER) || sectionTemplates.some((t) => Number(t.wp) === 662)
  for (const c of containers) {
    add({ collection: 'containers', type: 'Reusable container', id: Number(c.id), title: String(c.title), status: null, how: 'Form in the container', view: null, edit: `/admin/collections/containers/${c.id}` })
  }
  if (getStarted) {
    // Site templates that show the Get Started container (Reuse Templates → Show the form).
    const { rows: tpls } = await db.execute(sql`
      select id, title, template_type as type, single_layout as layout from reuse_templates
      where _status = 'published' and (
        (template_type = 'single' and single_layout = 'blog' and single_blog_contact_show)
        or (template_type = 'single' and single_layout in ('glossary', 'newsroom') and single_article_contact_show)
        or (template_type = 'listing' and listing_contact_form_show)
        or (template_type = 'block' and block_elementor_wp_id = 662)
      ) order by template_type, title`)
    for (const t of tpls) {
      const every = t.type === 'single' ? `every ${t.layout === 'blog' ? 'blog post' : `${t.layout} post`} using it` : t.type === 'listing' ? 'listing page' : 'section in pages'
      add({ collection: 'reuse-templates', type: `Template · ${every}`, id: Number(t.id), title: String(t.title ?? `#${t.id}`), status: null, how: 'Template shows the Get Started form', view: null, edit: `/admin/collections/reuse-templates/${t.id}` })
      if (t.type === 'block') templateIds.push({ id: Number(t.id), title: String(t.title), wp: 662 })
    }
    add({ collection: 'case-studies', type: 'Template · every case study', id: 0, title: 'Case study pages', status: null, how: 'Built into the case study page', view: null, edit: '/admin/collections/case-studies' })
  }

  // Pages that show a placed template through a Template widget (or its rendered Elementor section).
  if (templateIds.length) {
    const { rows: wps } = await db.execute(
      sql`select id, block_elementor_wp_id as wp from reuse_templates where id in (${sql.join(templateIds.map((t) => sql`${t.id}`), sql`, `)})`,
    )
    const wpOf = new Map(wps.map((r) => [Number(r.id), r.wp == null ? null : Number(r.wp)]))
    for (const tpl of templateIds) {
      const wp = tpl.wp ?? wpOf.get(tpl.id) ?? null
      for (const [collection, table, column, type] of SOURCES) {
        if (collection === 'reuse-templates') continue
        const t = sql.raw(`"${table}"`)
        const c = sql.raw(`"${column}"`)
        const byWidget = sql`jsonb_path_exists(${c}, 'lax $.** ? (@.widgetType == "template" && @.template == $tid)'::jsonpath, jsonb_build_object('tid', ${tpl.id}::int))`
        const bySection = wp ? sql` or position(${inJsonText(`data-elementor-id="${wp}"`)} in ${c}::text) > 0` : sql``
        const { rows } = await db
          .execute(sql`select id, title, "_status" as status from ${t} where ${c} is not null and (${byWidget}${bySection}) order by title limit 300`)
          .catch(() => ({ rows: [] as Row[] }))
        for (const r of rows) {
          add({
            collection,
            type,
            id: Number(r.id),
            title: String(r.title ?? `#${r.id}`),
            status: (r.status as string | null) ?? null,
            how: `Through the template "${tpl.title}"`,
            view: previewURL(collection, Number(r.id)),
            edit: `/admin/collections/${collection}/${r.id}`,
          })
        }
      }
    }
  }

  // Pages the submissions came from, by path (no domain, query string or #part).
  const { rows: sub } = await db.execute(sql`
    select regexp_replace(regexp_replace(coalesce(page_url, ''), '^https?://[^/]+', ''), '[?#].*$', '') as path,
           max(page) as page, count(*)::int as n, max(created_at) as last
    from form_entries
    where (form_id = ${id} or (form_id is null and form_name = ${title}))
      ${from ? sql`and created_at >= ${from}::date` : sql``}
      ${to ? sql`and created_at < (${to}::date + 1)` : sql``}
    group by 1 order by n desc, last desc limit 100`)
  const submitted = sub.map((r) => ({ path: String(r.path || '') || null, page: (r.page as string | null) ?? null, count: Number(r.n), last: r.last }))

  return Response.json({ title, placed, submitted }, { headers: { 'Cache-Control': 'no-store' } })
}
