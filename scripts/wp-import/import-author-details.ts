/**
 * Users → author page slug (WordPress's, for /author/<slug>/) and Author Details (Designation, Author
 * Profile Picture, Linkedin URL, Biographical Info) from
 * kanerika.com: each WordPress user's author page (/author/<slug>/) shows them (photo and designation
 * beside the name; bio and LinkedIn in the page's Yoast "Person" data). Only EMPTY fields are filled,
 * so nothing anyone typed in the CMS is replaced. WordPress is only read (GET, 3 s apart).
 *
 *   npx tsx scripts/wp-import/import-author-details.ts [--dry]
 *   (production: run through the prod wrapper, like the other imports)
 */
import 'dotenv/config'

import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'

const DRY = process.argv.includes('--dry')
const SITE = 'https://kanerika.com'
const UA = { 'User-Agent': 'Mozilla/5.0 (Kanerika CMS migration)' }
let last = 0
async function get(url: string) {
  const wait = last + 3000 - Date.now()
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  last = Date.now()
  return fetch(url, { headers: UA })
}

type WPUser = { id: number; name: string; slug: string }
type Details = { designation?: string; photo?: string; linkedin?: string; bio?: string }

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&#8217;|&rsquo;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** The author page's details. */
function parse(html: string, name: string): Details {
  const out: Details = {}
  // Yoast's Person data: bio and LinkedIn.
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const graph = (JSON.parse(m[1]) as { '@graph'?: Record<string, unknown>[] })['@graph'] ?? []
      const person = graph.find((n) => [].concat(n['@type'] as never).includes('Person' as never))
      if (person) {
        if (typeof person.description === 'string') out.bio = decode(person.description)
        const same = ([] as string[]).concat((person.sameAs as string[]) ?? [])
        out.linkedin = same.find((u) => /linkedin\.com\//i.test(u))
      }
    } catch {
      /* not JSON */
    }
  }
  // Beside the name heading: the photo before it, the designation right after it.
  const at = html.search(new RegExp(`>\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</h[1-6]>`))
  if (at > 0) {
    const before = html.slice(Math.max(0, at - 4000), at)
    const imgs = [...before.matchAll(/<img[^>]+>/g)].map((m) => m[0])
    const img = imgs.reverse().find((t) => /wp-content\/uploads\//.test(t))
    const src = img?.match(/data-src="([^"]+)"/)?.[1] ?? img?.match(/\ssrc="(https?:[^"]+)"/)?.[1]
    if (src) out.photo = src
    const after = html.slice(at, at + 1500)
    const des = after.match(/<(?:p|h[1-6])[^>]*class="elementor-heading-title[^"]*"[^>]*>([\s\S]*?)<\/(?:p|h[1-6])>/)?.[1]
    if (des && decode(des) && decode(des) !== name) out.designation = decode(des)
  }
  return out
}

async function main() {
  const payload = await getPayload({ config })
  const wpUsers = JSON.parse(fs.readFileSync('wp-exports/cache/users.json', 'utf8')) as WPUser[]
  const mediaFor = async (url: string, alt: string): Promise<number | null> => {
    const filename = decodeURIComponent(url.split('/').pop()!.split('?')[0])
    const found = await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })
    if (found.docs[0]) return (found.docs[0] as { id: number }).id
    if (DRY) return -1
    const res = await get(url)
    if (!res.ok) return null
    const data = Buffer.from(await res.arrayBuffer())
    const mimetype = res.headers.get('content-type')?.split(';')[0] || 'image/webp'
    const doc = await payload.create({ collection: 'media', data: { alt, title: alt } as never, file: { data, mimetype, name: filename, size: data.length }, overrideAccess: true })
    return (doc as { id: number }).id
  }

  let updated = 0
  for (const wp of wpUsers) {
    const cms = (await payload.find({ collection: 'users', where: { wpId: { equals: wp.id } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as
      | { id: number; name?: string; slug?: string | null; designation?: string | null; bio?: string | null; author_linkedin_url?: string | null; author_profile_picture?: number | null }
      | undefined
    if (!cms) {
      console.log(`- ${wp.name}: no CMS user (WordPress #${wp.id})`)
      continue
    }
    const res = await get(`${SITE}/author/${wp.slug}/`)
    if (!res.ok) {
      console.log(`- ${wp.name}: no author page (${res.status})`)
      continue
    }
    const d = parse(await res.text(), wp.name)
    const data: Record<string, unknown> = {}
    // Author page address: WordPress's own slug, so /author/<slug>/ URLs stay the same.
    if (!cms.slug?.trim() && wp.slug) data.slug = wp.slug
    if (!cms.designation?.trim() && d.designation) data.designation = d.designation
    if (!cms.bio?.trim() && d.bio) data.bio = d.bio
    if (!cms.author_linkedin_url?.trim() && d.linkedin) data.author_linkedin_url = d.linkedin
    if (!cms.author_profile_picture && d.photo) {
      const id = await mediaFor(d.photo, wp.name)
      if (id) data.author_profile_picture = id
    }
    const keys = Object.keys(data)
    console.log(`- ${wp.name}: ${keys.length ? `fills ${keys.join(', ')}` : 'nothing to fill'}${d.designation ? ` | ${d.designation}` : ''}`)
    if (keys.length && !DRY) {
      await payload.update({ collection: 'users', id: cms.id, data: data as never, overrideAccess: true, context: { skipNotify: true } })
      updated++
    }
  }
  console.log(`\n${DRY ? 'Dry run: nothing saved.' : `${updated} user(s) updated.`}`)
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
