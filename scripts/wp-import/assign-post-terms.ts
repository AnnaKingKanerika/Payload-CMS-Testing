/**
 * Posts already in the CMS → their Tags, Domains, Industries and Services, as on WordPress (each post's
 * current terms are read from WordPress: GET, 3 s apart). Only those four fields change; a tag
 * missing in the CMS is created (only tags posts use are copied). A post
 * with unpublished draft changes is skipped and listed (saving it would publish the draft).
 * Run import-terms.ts first (domains_tag industries_tag services_tag).
 *
 *   npx tsx scripts/wp-import/assign-post-terms.ts [--dry]
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

import { postTags, postTerms, type WpPostTerms } from './post-terms'
import { wpGet } from './wp'

const DRY = process.argv.includes('--dry')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const ids = (v: unknown) => ((v as (number | { id: number })[] | null | undefined) ?? []).map((x) => (typeof x === 'number' ? x : x.id)).sort((a, b) => a - b)
const same = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((x, i) => x === [...b].sort((p, q) => p - q)[i])

async function main() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'posts', where: { wpId: { exists: true } }, limit: 0, pagination: false, depth: 0, overrideAccess: true })
  let updated = 0
  let unchanged = 0
  const skipped: string[] = []
  for (const post of docs as unknown as { id: number; wpId: number; title: string; _status?: string; tags?: unknown; domains?: unknown; industries?: unknown; services?: unknown }[]) {
    const wp = await wpGet<WpPostTerms & { tags?: number[] }>(`/wp-json/wp/v2/posts/${post.wpId}?context=edit&_fields=id,tags,domains_tag,industries_tag,services_tag`)
      .then((r) => r.body)
      .catch(() => null)
    await sleep(3000)
    if (!wp) {
      skipped.push(`${post.title}: not found on WordPress`)
      continue
    }
    const t = await postTerms(payload, wp)
    const tg = await postTags(payload, wp.tags, DRY)
    if (tg.created.length) console.log(`  ${DRY ? 'would create' : 'created'} tags: ${tg.created.join(', ')}`)
    if (same(ids(post.tags), tg.ids) && same(ids(post.domains), t.domains) && same(ids(post.industries), t.industries) && same(ids(post.services), t.services)) {
      unchanged++
      continue
    }
    // Unpublished draft changes: saving now would publish them. Left for the editor.
    if (post._status === 'published') {
      const { docs: latest } = await payload.findVersions({ collection: 'posts', where: { parent: { equals: post.id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
      if ((latest[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft') {
        skipped.push(`${post.title}: has unpublished changes (set by hand: ${tg.ids.length + tg.created.length} tags, ${t.domains.length + t.industries.length + t.services.length} terms)`)
        continue
      }
    }
    console.log(`- ${post.title}: tags ${DRY ? tg.ids.length + tg.created.length : tg.ids.length}, domains ${t.domains.length}, industries ${t.industries.length}, services ${t.services.length}${t.missing.length ? ` (missing in the CMS: ${t.missing.join(', ')})` : ''}`)
    if (!DRY) {
      await payload.update({
        collection: 'posts',
        id: post.id,
        data: { tags: tg.ids, domains: t.domains, industries: t.industries, services: t.services } as never,
        draft: post._status !== 'published',
        overrideAccess: true,
        context: { disableRevalidate: true, skipNotify: true },
      })
    }
    updated++
  }
  console.log(`\n${DRY ? 'Dry run: ' : ''}${updated} post(s) ${DRY ? 'would be ' : ''}updated, ${unchanged} already right, ${skipped.length} skipped.`)
  for (const s of skipped) console.log(`  skipped: ${s}`)
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
