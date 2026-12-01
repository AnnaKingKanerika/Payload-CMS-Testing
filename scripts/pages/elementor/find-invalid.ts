// Dev: which block of a converted layout fails validation (temporary local drafts, deleted at once).
//   npx tsx scripts/pages/elementor/find-invalid.ts wp-exports/cache/dump-93373.json
import 'dotenv/config'
import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'
type N = { type?: string; fields?: Record<string, unknown>; children?: N[] }
;(async () => {
  const payload = await getPayload({ config })
  const dump = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as { root: { children: N[] } }
  const wrap = (children: N[]) => ({ root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children } })
  const tryNodes = async (nodes: N[]) => {
    try {
      const d = await payload.create({ collection: 'pages', data: { title: 'zz-validate', slug: `zz-validate-${Date.now()}`, _status: 'published', content: wrap(nodes) } as never, overrideAccess: true })
      await payload.delete({ collection: 'pages', id: (d as { id: number }).id, overrideAccess: true })
      return null
    } catch (e) {
      return (e as { data?: { errors?: unknown[] } }).data?.errors ?? String(e)
    }
  }
  /** Narrow to the deepest failing block. */
  const narrow = async (node: N, depth: number): Promise<void> => {
    const f = node.fields ?? {}
    const kids: N[] = (((f.content as { root?: { children?: N[] } })?.root?.children) ?? []).filter((k) => k.type === 'block')
    const itemKids = ((f.items as { content?: { root?: { children?: N[] } } }[]) ?? []).flatMap((it) => it.content?.root?.children ?? []).filter((k) => k.type === 'block')
    for (const k of [...kids, ...itemKids]) {
      if (await tryNodes([k])) return narrow(k, depth + 1)
    }
    const copy = JSON.parse(JSON.stringify(node)) as N
    console.log(`FAILING block (depth ${depth}): ${f.blockType} ${f.widgetType ?? ''} #${f.elementId}`)
    console.log(JSON.stringify(await tryNodes([copy])).slice(0, 800))
    console.log(JSON.stringify(f, (k, v) => (k === 'content' || k === 'body' ? (v ? '(lexical)' : v) : v)).slice(0, 1500))
  }
  for (const top of dump.root.children) {
    if (await tryNodes([top])) {
      await narrow(top, 0)
      break
    }
  }
  process.exit(0)
})()
