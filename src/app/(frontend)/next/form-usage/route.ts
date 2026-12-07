import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { previewURL } from '@/lib/site/routes'

/**
 * A form's edit screen, sidebar "Pages with this form" (src/components/admin/FormPages):
 * GET ?id=<form id> → where the form is placed and which pages its submissions came from.
 *   placed:    content whose text holds the form: an Elementor form with the form's name (the
 *              imported pages, popups, reusable templates) or a Form block / popup form set to it.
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
  ['popups', 'popups', 'content', 'Popup'],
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
  const id = Number(new URL(request.url).searchParams.get('id'))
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
    const status = table === 'popups' ? sql.raw('null') : sql.raw('"_status"')
    const byName = sql.join(
      needles.map((n) => sql`position(${n} in ${c}::text) > 0`),
      sql` or `,
    )
    const byBlock = sql`(${c}::text like '%"blockType": "form"%' and jsonb_path_exists(${c}, ${blockPath}::jsonpath, jsonb_build_object('id', ${id}::int)))`
    const byRelation = table === 'popups' ? sql` or "form_id" = ${id}` : sql``
    const { rows } = await db
      .execute(
        sql`select id, title, ${status} as status, (${byName}) as by_name from ${t} where ${c} is not null and ((${byName}) or ${byBlock}${byRelation}) order by title limit 200`,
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
        how: r.by_name ? 'Form in the page layout' : table === 'popups' ? 'Popup form' : 'Form block',
        view: collection === 'reuse-templates' || collection === 'popups' ? null : previewURL(collection, Number(r.id)),
        edit: `/admin/collections/${collection}/${r.id}`,
      })
    }
  }

  // Pages the submissions came from, by path (no domain, query string or #part).
  const { rows: sub } = await db.execute(sql`
    select regexp_replace(regexp_replace(coalesce(page_url, ''), '^https?://[^/]+', ''), '[?#].*$', '') as path,
           max(page) as page, count(*)::int as n, max(created_at) as last
    from form_entries
    where form_id = ${id} or (form_id is null and form_name = ${title})
    group by 1 order by n desc, last desc limit 100`)
  const submitted = sub.map((r) => ({ path: String(r.path || '') || null, page: (r.page as string | null) ?? null, count: Number(r.n), last: r.last }))

  return Response.json({ title, placed, submitted }, { headers: { 'Cache-Control': 'no-store' } })
}
