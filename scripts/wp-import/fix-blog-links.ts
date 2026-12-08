/**
 * Repairs links in imported blog posts, from the WordPress snapshot (wp-exports/cache/content-posts.json).
 * Dry run unless --write. Works on the CMS's current content, so later team edits are kept.
 *
 *   --rel        copy WordPress's nofollow / sponsored / ugc onto the matching links (fields.rel)
 *   --phrase     link "Change management" in ai-agent-development-companies (added on WordPress 5 Dec)
 *   --cta        case-study/service/... boxes whose text had a link: the import took that link as the
 *                button and dropped the text. Fixes boxes still exactly as imported; others are listed.
 *   --ids=1,2    only these WordPress post IDs
 *
 * Needs the site code that renders fields.rel and links in box text before --cta --write goes live.
 */
import 'dotenv/config'
import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import { decode } from './entities'
import { ctaCardFields } from './gutenberg'
import { relativeLinks } from './import-kit'
import { applyLinkRel, seoRelByHref } from './link-rel'

const args = process.argv.slice(2)
const has = (f: string) => args.includes(`--${f}`)
const WRITE = has('write')
const ONLY = args.find((a) => a.startsWith('--ids='))?.slice(6).split(',').map(Number)

if (!(process.env.DATABASE_URL ?? '').includes('ep-lingering') && !(process.env.DATABASE_URL ?? '').includes('localhost')) {
  console.error('Unknown database: refusing to run.')
  process.exit(1)
}

type WP = { id: number; status: string; link: string; content: { raw: string } }
type LNode = { type?: string; text?: string; fields?: Record<string, any>; children?: LNode[]; [k: string]: unknown }

const wpPosts = (JSON.parse(fs.readFileSync(path.resolve('wp-exports/cache/content-posts.json'), 'utf8')) as WP[]).filter(
  (p) => !ONLY || ONLY.includes(p.id),
)
const text = (html: string) => decode(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
const walk = (nodes: LNode[] | undefined, fn: (n: LNode, parent: LNode[] , i: number) => void) =>
  nodes?.forEach((n, i) => {
    fn(n, nodes, i)
    walk(n.children, fn)
  })

// ---- the three repairs, each returns a list of human-readable changes ----

function fixRel(root: LNode, wp: WP): string[] {
  const rels = seoRelByHref(wp.content.raw)
  if (!rels.size) return []
  const before = JSON.stringify(root)
  const n = applyLinkRel(root.children as never, rels)
  return n && JSON.stringify(root) !== before ? [`${n} link(s): ${[...new Set([...rels.values()].flat())].join('/')} set`] : []
}

/** ai-agent-development-companies: on 5 Dec WordPress re-pointed "Change management" from the glossary to the blog. */
function fixPhrase(root: LNode, wp: WP): string[] {
  if (wp.id !== 97841) return []
  const FROM = '/glossary/change-management/'
  const TO = '/blogs/ai-change-management/'
  if (JSON.stringify(root).includes(TO)) return []
  let done = 0
  walk(root.children, (n) => {
    if (n.type === 'link' && n.fields?.url === FROM && n.children?.map((c) => c.text).join('') === 'Change management') {
      n.fields.url = TO
      done++
    }
  })
  return done ? [`"Change management" link: ${FROM} -> ${TO}`] : ['WARNING: "Change management" link not found']
}

function fixCta(root: LNode, wp: WP): string[] {
  const out: string[] = []
  const boxes = [...wp.content.raw.matchAll(/<figure class="cta-block (cta-(?:service|checklist|datasheet|casestudy|demo))[\s\S]*?<\/figure>/g)]
  const blocks: LNode[] = []
  walk(root.children, (n) => n.type === 'block' && n.fields?.blockType === 'cta' && blocks.push(n))
  for (const m of boxes) {
    const html = m[0]
    const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((x) => x[1]).filter((p) => text(p))
    if (!paras.some((p) => /<a\b/i.test(p) && !/^\s*<a\b[^>]*>[\s\S]*?<\/a>\s*$/i.test(p))) continue // text had no link: imported fine
    const want = ctaCardFields(html, paras, { swap: relativeLinks }, ['', ''])?.fields as Record<string, any> | undefined
    if (!want) continue
    // What the old converter made: button = the first link in the box.
    const first = html.match(/<a\b[^>]*href="([^"]+)"[^>]*>/i)?.[1]
    const oldUrl = first ? relativeLinks(decode(first)) : undefined
    const block = blocks.find((b) => b.fields!.title === want.title)
    if (!block) {
      out.push(`WARNING: box "${want.title}" not found in the CMS`)
      continue
    }
    const f = block.fields!
    if (f.buttonUrl === want.buttonUrl && f.description === want.description) continue // already right
    if (f.buttonUrl !== oldUrl) {
      out.push(`SKIPPED (edited in the CMS): "${want.title}" button ${f.buttonUrl}`)
      continue
    }
    out.push(`box "${want.title}": button ${f.buttonUrl} -> ${want.buttonUrl}; text restored with ${(want.description?.match(/<a\b/g) ?? []).length} link(s)`)
    Object.assign(f, { buttonUrl: want.buttonUrl, buttonLabel: want.buttonLabel, newTab: want.newTab, description: want.description })
  }
  return out
}

// ---- run ----

const payload = await getPayload({ config })
const wanted = wpPosts.filter((wp) => {
  const raw = wp.content.raw ?? ''
  return (has('rel') && seoRelByHref(raw).size) || (has('phrase') && wp.id === 97841) || (has('cta') && /<figure class="cta-block cta-/.test(raw))
})
console.log(`${WRITE ? 'WRITE' : 'DRY RUN'} | ${wanted.length} WordPress posts to look at`)

let changedPosts = 0
const skippedDraft: string[] = []
for (let i = 0; i < wanted.length; i += 50) {
  const chunk = wanted.slice(i, i + 50)
  const docs = (
    await payload.find({
      collection: 'posts',
      where: { wpId: { in: chunk.map((p) => p.id) } },
      draft: true,
      depth: 0,
      pagination: false,
      overrideAccess: true,
      select: { wpId: true, slug: true, _status: true, content: true, updatedAt: true },
    })
  ).docs as unknown as { id: number; wpId: number; slug: string; _status: string; content?: { root: LNode }; updatedAt: string }[]
  for (const doc of docs) {
    const wp = chunk.find((p) => p.id === Number(doc.wpId))!
    if (!doc.content?.root) continue
    const root = structuredClone(doc.content.root)
    const changes = [
      ...(has('rel') ? fixRel(root, wp) : []),
      ...(has('phrase') ? fixPhrase(root, wp) : []),
      ...(has('cta') ? fixCta(root, wp) : []),
    ]
    const real = changes.filter((c) => !/^(WARNING|SKIPPED)/.test(c))
    if (!changes.length) continue
    console.log(`\n#${doc.id} (WP ${doc.wpId}) ${doc.slug} [${doc._status}]`)
    for (const c of changes) console.log('  ' + c)
    if (!real.length) continue
    // A published post with a newer unsaved draft on top: leave it (we would publish the draft).
    if (doc._status === 'published') {
      const pub = (await payload.findByID({ collection: 'posts', id: doc.id, draft: false, depth: 0, overrideAccess: true, select: { updatedAt: true } })) as { updatedAt: string }
      if (pub.updatedAt !== doc.updatedAt) {
        skippedDraft.push(`#${doc.id} ${doc.slug}`)
        console.log('  NOT SAVED: has a newer draft than the published version')
        continue
      }
    }
    changedPosts++
    if (WRITE) {
      await payload.update({
        collection: 'posts',
        id: doc.id,
        data: { content: { ...doc.content, root } } as never,
        draft: doc._status !== 'published',
        overrideAccess: true,
        context: { disableRevalidate: true },
      })
      console.log('  saved')
    }
  }
}
console.log(`\n${changedPosts} post(s) ${WRITE ? 'updated' : 'would be updated'}${skippedDraft.length ? `; left alone (newer draft): ${skippedDraft.join(', ')}` : ''}`)
process.exit(0)
