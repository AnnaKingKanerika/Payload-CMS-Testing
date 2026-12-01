// Dev: time loading and rendering one migrated page.  npx tsx scripts/pages/elementor/time-render.ts 93373
import 'dotenv/config'
import config from '@payload-config'
import { getPayload } from 'payload'
import { renderElementor } from '../../../src/elementor/render'
;(async () => {
  const payload = await getPayload({ config })
  const wpId = Number(process.argv[2])
  for (const depth of [0, 2]) {
    const t0 = Date.now()
    const r = await payload.find({ collection: 'pages', where: { wpId: { equals: wpId } }, depth, limit: 1 })
    console.log(`find depth ${depth}: ${Date.now() - t0} ms, content ${JSON.stringify(r.docs[0]?.content ?? {}).length} chars`)
  }
  const doc = (await payload.find({ collection: 'pages', where: { wpId: { equals: wpId } }, depth: 0, limit: 1 })).docs[0] as unknown as { content: never }
  const t1 = Date.now()
  const html = renderElementor(doc.content, { media: () => ({ url: '/x.png' }), template: () => null })
  console.log(`render: ${Date.now() - t1} ms, ${html.length} chars`)
  process.exit(0)
})()
