/**
 * The header and footer menus (Appearance → Reuse Templates, types Header / Footer) after the page
 * migration: every link is checked on the CMS site, and links written as full kanerika.com
 * addresses are turned into paths so they open the migrated pages on any domain.
 *   npx tsx scripts/pages/check-menu-links.ts [--base=http://localhost:3000] [--fix]
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true])) as Record<string, string | true>
const BASE = typeof args.base === 'string' ? args.base : 'http://localhost:3000'
const URL_KEYS = new Set(['url', 'href', 'tabUrl', 'link', 'ctaUrl', 'buttonUrl'])
const SITE = /^https?:\/\/(www\.)?kanerika\.com/i

async function main() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'reuse-templates', where: { templateType: { in: ['header', 'footer'] } }, limit: 20, depth: 0, draft: true })
  const results = new Map<string, number>()
  const toCheck = new Set<string>()
  for (const doc of docs as unknown as Record<string, unknown>[]) {
    let changed = 0
    const urls: string[] = []
    const walk = (v: unknown) => {
      if (!v || typeof v !== 'object') return
      if (Array.isArray(v)) return v.forEach(walk)
      const o = v as Record<string, unknown>
      for (const [k, val] of Object.entries(o)) {
        if (URL_KEYS.has(k) && typeof val === 'string' && val.trim()) {
          if (SITE.test(val) && !/\/wp-content\//.test(val)) {
            o[k] = val.replace(SITE, '') || '/'
            changed++
          }
          urls.push(String(o[k]))
        } else walk(val)
      }
    }
    walk(doc.templateType === 'header' ? doc.header : doc.footer)
    console.log(`${doc.title} (${doc.templateType}): ${urls.length} links, ${changed} full kanerika.com addresses`)
    if (changed && args.fix) {
      const key = doc.templateType === 'header' ? 'header' : 'footer'
      await payload.update({ collection: 'reuse-templates', id: doc.id as number, data: { [key]: doc[key] } as never, overrideAccess: true, draft: doc._status !== 'published' })
      console.log('   fixed: now paths')
    }
    for (const u of urls) if (u.startsWith('/') && !u.startsWith('//')) toCheck.add(u.split('#')[0])
  }
  const list = [...toCheck]
  for (let i = 0; i < list.length; i += 6) {
    await Promise.all(
      list.slice(i, i + 6).map(async (u) => {
        const res = await fetch(`${BASE}${u}`, { redirect: 'manual', signal: AbortSignal.timeout(120000) }).catch(() => null)
        results.set(u, res?.status ?? 0)
      }),
    )
  }
  const bad = [...results].filter(([, s]) => s !== 200)
  console.log(`\nInternal links checked: ${results.size}; not opening a page: ${bad.length}`)
  for (const [u, s] of bad) console.log(`  ${s} ${u}`)
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.message : e)
  process.exit(1)
})
