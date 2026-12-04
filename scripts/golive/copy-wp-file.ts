/**
 * Copies one file from kanerika.com into Media (Blob) and points every current row and saved version
 * that uses its kanerika.com address at the Media copy instead.
 *
 *   npx tsx scripts/golive/copy-wp-file.ts <https://kanerika.com/wp-content/...>
 *
 * WordPress is only read (one GET). Env: DATABASE_URL, PAYLOAD_SECRET, BLOB_READ_WRITE_TOKEN.
 */
import config from '@payload-config'
import pg from 'pg'
import { getPayload } from 'payload'

const url = process.argv[2]
if (!/^https:\/\/kanerika\.com\/wp-content\//.test(url ?? '')) throw new Error('Pass a https://kanerika.com/wp-content/... address')

async function main() {
  const payload = await getPayload({ config })
  const name = decodeURIComponent(url.split('/').pop()!)
  const found = await payload.find({ collection: 'media', where: { filename: { equals: name } }, limit: 1, depth: 0, overrideAccess: true })
  let doc = found.docs[0] as { id: number; url: string } | undefined
  if (!doc) {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS import)' } })
    if (!res.ok) throw new Error(`Download failed (${res.status})`)
    const data = Buffer.from(await res.arrayBuffer())
    doc = (await payload.create({
      collection: 'media',
      data: { alt: 'Map placeholder', title: name } as never,
      file: { data, mimetype: res.headers.get('content-type')?.split(';')[0] || 'image/jpeg', name, size: data.length },
      overrideAccess: true,
    })) as unknown as { id: number; url: string }
    console.log(`Media #${doc.id} ${doc.url}`)
  }
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  await c.connect()
  const path = url.replace('https://kanerika.com', '')
  const forms = [url, url.replace(/\//g, '\\/')]
  const cols = (
    await c.query<{ t: string; col: string; type: string }>(
      `select c.table_name t, c.column_name col, c.data_type type from information_schema.columns c
       join information_schema.columns k on k.table_schema=c.table_schema and k.table_name=c.table_name and k.column_name='id'
       where c.table_schema='public' and c.data_type in ('text','character varying','jsonb') and c.table_name !~ '^payload_|form_'`,
    )
  ).rows
  let n = 0
  await c.query('begin')
  for (const { t, col, type } of cols) {
    const rows = (await c.query<{ id: unknown; v: string }>(`select id, "${col}"::text v from "${t}" where "${col}"::text like $1`, [`%${path.split('/').pop()}%`])).rows
    for (const r of rows) {
      let v = r.v
      for (const f of forms) v = v.split(f).join(f.includes('\\/') ? doc.url.replace(/\//g, '\\/') : doc.url)
      // jsonb text form escapes a backslash as \\
      v = v.split(url.replace(/\//g, '\\\\/')).join(doc.url.replace(/\//g, '\\\\/'))
      if (v === r.v) continue
      if (type === 'jsonb') JSON.parse(v)
      await c.query(`update "${t}" set "${col}" = $1${type === 'jsonb' ? '::jsonb' : ''} where id = $2`, [v, r.id])
      n++
      console.log(`  ${t}#${r.id}.${col}`)
    }
  }
  await c.query('commit')
  console.log(`${n} rows now use ${doc.url}`)
  await c.end()
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
