/**
 * Links to the site's own pages become relative ("/blogs/x/"), so content works on any domain
 * (test site now, kanerika.com after go-live) without another rewrite.
 *
 *   npx tsx scripts/golive/relative-links.ts            dry run: what would change, per table.column
 *   npx tsx scripts/golive/relative-links.ts --write    apply
 *
 * Hosts: https://kanerika.com (and www), the old test site kanerika-website.vercel.app, localhost:3000.
 * Left alone: WordPress files and endpoints (/wp-content/, /wp-admin/, /wp-json/, /wp-includes/), and
 * form entries / submissions (what visitors sent). Current rows and saved versions are both changed,
 * so the admin shows what the website shows. JSON columns are changed string by string (valid JSON).
 * Env: DATABASE_URL.
 */
import pg from 'pg'

const WRITE = process.argv.includes('--write')
const HOST = String.raw`(?:localhost:3000|kanerika-website\.vercel\.app|(?:www\.)?kanerika\.com)`
// group 1: the slash form (/, \/), group 2: the path's first slash if any
const LINK = new RegExp(String.raw`https?:(\\?\/)\1` + HOST + String.raw`(?![\w.-])(?!(?:\\?\/)wp-(?:content|admin|json|includes)\b)(\\?\/)?`, 'g')
const SQL_FIND = String.raw`https?:(\\?/){2}(localhost:3000|kanerika-website\.vercel\.app|(www\.)?kanerika\.com)`
const SKIP = /^payload_|form_entries|form_submissions|^media$|^_?media_/

const fix = (s: string) => s.replace(LINK, (_m, slash: string, pathSlash?: string) => pathSlash ?? slash)

function walk(v: unknown, n: { count: number }): unknown {
  if (typeof v === 'string') {
    const out = fix(v)
    if (out !== v) n.count += (v.match(LINK) ?? []).length
    return out
  }
  if (Array.isArray(v)) return v.map((x) => walk(x, n))
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, n)]))
  return v
}

async function main() {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await c.connect()
  const cols = (
    await c.query<{ t: string; col: string; type: string }>(
      `select c.table_name t, c.column_name col, c.data_type type from information_schema.columns c
       join information_schema.columns k on k.table_schema=c.table_schema and k.table_name=c.table_name and k.column_name='id'
       where c.table_schema='public' and c.data_type in ('text','character varying','jsonb')`,
    )
  ).rows.filter((r) => !SKIP.test(r.t))
  const summary: string[] = []
  let total = 0
  if (WRITE) await c.query('begin')
  for (const { t, col, type } of cols) {
    const rows = (await c.query<{ id: unknown; v: unknown }>(`select id, "${col}" v from "${t}" where "${col}"::text ~ $1`, [SQL_FIND])).rows
    let links = 0
    let changedRows = 0
    for (const r of rows) {
      const n = { count: 0 }
      const next = type === 'jsonb' ? walk(r.v, n) : walk(String(r.v), n)
      if (!n.count) continue
      links += n.count
      changedRows++
      if (WRITE) await c.query(`update "${t}" set "${col}" = $1${type === 'jsonb' ? '::jsonb' : ''} where id = $2`, [type === 'jsonb' ? JSON.stringify(next) : next, r.id])
    }
    if (links) summary.push(`${String(links).padStart(5)} links in ${String(changedRows).padStart(4)} rows  ${t}.${col}`)
    total += links
  }
  if (WRITE) await c.query('commit')
  console.log(summary.join('\n'))
  console.log(`${WRITE ? 'Changed' : 'Would change'} ${total} links.`)
  // What is left on purpose
  const left = (
    await c.query<{ n: string }>(
      `select count(*) n from (select 1 from pages where content::text ~ $1 union all select 1 from posts where content::text ~ $1) x`,
      [String.raw`https?://(www\.)?kanerika\.com/wp-(admin|json)`],
    )
  ).rows[0].n
  console.log(`Rows still linking to WordPress endpoints (wp-admin / wp-json, left on purpose): ${left}`)
  await c.end()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
