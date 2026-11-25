/**
 * Downloads the Elementor "Single" templates of kanerika.com (the layout of one post, case study,
 * webinar…) with their display conditions, into wp-exports/elementor-templates/single-*.json.
 *
 *   npx tsx scripts/wp-import/fetch-single-templates.ts            (list + download)
 *   npx tsx scripts/wp-import/fetch-single-templates.ts --list     (only list them)
 *
 * Read-only: GET requests only (wp.ts), one at a time with a pause between requests so the live
 * site is not loaded. Nothing is written to WordPress or to the CMS.
 */
import fs from 'node:fs'
import path from 'node:path'

import { wpGet } from './wp'

const DIR = path.resolve('wp-exports/elementor-templates')
const PAUSE_MS = 3000
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Template = {
  id: number
  status: string
  title: { raw?: string; rendered?: string }
  meta?: { _elementor_template_type?: string; _elementor_conditions?: string[] | string; _elementor_data?: string }
}

/** Elementor template types that lay out one item. */
const SINGLE_TYPES = new Set(['single', 'single-post', 'single-page', 'product'])

let requests = 0
async function politeGet<T>(url: string): Promise<T> {
  if (requests++) await sleep(PAUSE_MS)
  return (await wpGet<T>(url)).body
}

async function main() {
  fs.mkdirSync(DIR, { recursive: true })

  // --ids=7528,53757: download templates that the single templates embed (forms, loop cards…).
  const ids = process.argv.find((a) => a.startsWith('--ids='))?.slice(6).split(',').filter(Boolean)
  if (ids?.length) {
    for (const id of ids) {
      const t = await politeGet<Template>(`/wp-json/wp/v2/elementor_library/${id}?context=edit`)
      const file = path.join(DIR, `part-${id}.json`)
      fs.writeFileSync(
        file,
        JSON.stringify({ id: t.id, title: t.title.raw, type: t.meta?._elementor_template_type, content: JSON.parse(t.meta?._elementor_data || '[]') }, null, 1),
      )
      console.log(`saved ${path.basename(file)}: ${t.title.raw} [${t.meta?._elementor_template_type}]`)
    }
    return
  }

  const all: Template[] = []
  for (let page = 1; ; page++) {
    const batch = await politeGet<Template[]>(
      `/wp-json/wp/v2/elementor_library?context=edit&per_page=100&page=${page}&status=publish,draft,private&_fields=id,status,title,meta`,
    ).catch((e: Error) => (page > 1 && /invalid page|rest_post_invalid_page_number/i.test(e.message) ? [] : Promise.reject(e)))
    all.push(...batch)
    if (batch.length < 100) break
  }
  const singles = all.filter((t) => SINGLE_TYPES.has(t.meta?._elementor_template_type ?? ''))
  const conditionsOf = (t: Template) => {
    const c = t.meta?._elementor_conditions
    return Array.isArray(c) ? c : c ? [c] : []
  }
  console.log(`${all.length} Elementor templates, ${singles.length} single templates:\n`)
  for (const t of singles) {
    console.log(`#${t.id} [${t.meta?._elementor_template_type}] ${t.status.padEnd(7)} ${t.title.raw ?? t.title.rendered}`)
    console.log(`     conditions: ${conditionsOf(t).join(' ; ') || '(none: not shown anywhere)'}`)
  }
  fs.writeFileSync(
    path.join(DIR, 'single-index.json'),
    JSON.stringify(singles.map((t) => ({ id: t.id, status: t.status, type: t.meta?._elementor_template_type, title: t.title.raw, conditions: conditionsOf(t) })), null, 2),
  )
  if (process.argv.includes('--list')) return

  for (const t of singles) {
    const full = await politeGet<Template>(`/wp-json/wp/v2/elementor_library/${t.id}?context=edit`)
    const slug = (t.title.raw ?? String(t.id)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const file = path.join(DIR, `single-${slug}-${t.id}.json`)
    fs.writeFileSync(
      file,
      JSON.stringify({ id: t.id, title: t.title.raw, type: t.meta?._elementor_template_type, conditions: conditionsOf(t), content: JSON.parse(full.meta?._elementor_data || '[]') }, null, 1),
    )
    console.log(`saved ${path.basename(file)}`)
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e)
    process.exit(1)
  },
)
