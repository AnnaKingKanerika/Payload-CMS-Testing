/**
 * WordPress's custom CSS uses CSS nesting (".iconbox_list { & ul { … } }"). The importer scoped the
 * nested rules as well as their parent, which made ".iconbox_list :where(.kc-el) ul": it matches
 * nothing, so those styles were lost (fixed in scripts/pages/elementor/css.ts for new imports). This
 * removes the extra ":where(.kc-el)" from nested rules in the CSS saved on pages and Reuse
 * Templates; nothing else changes.
 *
 *   npx tsx scripts/pages/fix-nested-css.ts [--write]
 *
 * A page or template with unpublished draft changes is left alone (a save would publish them).
 */
import 'dotenv/config'
import postcss, { type Rule } from 'postcss'
import { getPayload } from 'payload'
import config from '@payload-config'

const WRITE = process.argv.includes('--write')
const payload = await getPayload({ config })
console.log('database host:', new URL(process.env.DATABASE_URL || process.env.DATABASE_URI || 'x://none').hostname)

function fixCss(css: string): { css: string; n: number } {
  let root
  try {
    root = postcss.parse(css)
  } catch {
    return { css, n: 0 }
  }
  let n = 0
  root.walkRules((r: Rule) => {
    let inRule = false
    for (let p = r.parent as { type?: string; parent?: unknown } | undefined; p; p = p.parent as typeof p) if (p.type === 'rule') inRule = true
    if (!inRule) return
    const fixed = r.selectors.map((s) => s.replace(/^:where\(\.kc-el\)\s+/, ''))
    if (fixed.join() !== r.selectors.join()) {
      r.selectors = fixed
      n++
    }
  })
  return { css: n ? root.toString() : css, n }
}
const hasDraft = async (collection: 'pages' | 'reuse-templates', id: number) => {
  const v = await payload.findVersions({ collection, where: { parent: { equals: id } }, sort: '-updatedAt', limit: 1, depth: 0, overrideAccess: true })
  return (v.docs[0] as { version?: { _status?: string } } | undefined)?.version?._status === 'draft'
}

let saved = 0
const skipped: string[] = []
for (const collection of ['reuse-templates', 'pages'] as const) {
  for (let page = 1; ; page++) {
    const res = await payload.find({ collection, depth: 0, limit: 100, page, overrideAccess: true, select: collection === 'pages' ? { path: true, elementor: true } : { title: true, block: true } } as never)
    for (const d of res.docs as unknown as { id: number; path?: string; title?: string; elementor?: { css?: string | null }; block?: { elementor?: { css?: string | null } } }[]) {
      const css = collection === 'pages' ? d.elementor?.css : d.block?.elementor?.css
      if (!css || !css.includes(':where(.kc-el)')) continue
      const { css: out, n } = fixCss(css)
      if (!n) continue
      const name = collection === 'pages' ? d.path : `template ${d.id} "${d.title}"`
      if (await hasDraft(collection, d.id)) {
        skipped.push(`${name} (unpublished draft changes)`)
        continue
      }
      console.log(`${name}: ${n} nested rule(s)`)
      if (!WRITE) continue
      if (collection === 'pages') {
        const full = (await payload.findByID({ collection, id: d.id, depth: 0, overrideAccess: true })) as unknown as { elementor?: Record<string, unknown> }
        await payload.update({ collection, id: d.id, data: { elementor: { ...full.elementor, css: out } } as never, overrideAccess: true, context: { skipNotify: true } })
      } else {
        const full = (await payload.findByID({ collection, id: d.id, depth: 0, overrideAccess: true })) as unknown as { block?: Record<string, unknown> & { elementor?: Record<string, unknown> } }
        await payload.update({ collection, id: d.id, data: { block: { ...full.block, elementor: { ...full.block?.elementor, css: out } } } as never, overrideAccess: true, context: { skipNotify: true } })
      }
      saved++
    }
    if (!res.hasNextPage) break
  }
}
if (skipped.length) console.log(`\nSkipped:\n  ${skipped.join('\n  ')}`)
console.log(WRITE ? `\nSaved ${saved}.` : '\nDry run: nothing written. Run with --write to save.')
process.exit(0)
