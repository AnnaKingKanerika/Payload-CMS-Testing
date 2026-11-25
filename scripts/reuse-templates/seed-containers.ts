/**
 * Creates the Reusable Containers (src/collections/Containers.ts) for sections that kanerika.com
 * shows on many pages, and points the pages at them.
 *
 *   npx tsx scripts/reuse-templates/seed-containers.ts          (add --dry to only print)
 *
 * Get Started form ("Let’s Transform Your Business", Elementor template 662, on 40+ pages): copied
 * from the home page's Contact Form section, which then becomes a "Container" section. Post,
 * listing and case study templates show it by its slug (GET_STARTED_CONTAINER).
 * Local only: nothing is read from or written to WordPress. Running it again updates.
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

import { mediaImporter } from '../wp-import/live'

const GET_STARTED = 'get-started-form'

async function main() {
  const dry = process.argv.includes('--dry')
  const payload = await getPayload({ config })

  const { docs: homes } = await payload.find({ collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0, draft: true })
  const home = homes[0] as { id: number; sections?: Record<string, unknown>[] } | undefined
  if (!home) throw new Error('No home page in the CMS.')

  const { docs: existing } = await payload.find({ collection: 'containers', where: { slug: { equals: GET_STARTED } }, limit: 1, depth: 0 })
  let containerId = (existing[0] as { id?: number } | undefined)?.id
  const homeForm = home.sections?.find((s) => s.blockType === 'contactSection')

  if (!containerId) {
    if (!homeForm) throw new Error('The home page has no Contact Form section to copy.')
    const { id: _id, blockName: _bn, ...form } = homeForm
    const data = {
      title: 'Get Started Form',
      slug: GET_STARTED,
      usedOn:
        '"Let’s Transform Your Business" (WordPress Elementor template 662 "Get Started form"): home page, listing pages, blog / glossary / newsroom posts, case studies.',
      sections: [{ ...form, blockType: 'contactSection', formName: 'Get Started form', blockName: 'Let’s Transform Your Business' }],
    }
    console.log(dry ? 'Would create container:' : 'Creating container:', JSON.stringify(data, null, 2))
    if (!dry) containerId = ((await payload.create({ collection: 'containers', data: data as never, overrideAccess: true })) as { id: number }).id
  } else console.log(`Container "${GET_STARTED}" exists (#${containerId}).`)

  // Settings of Elementor template 662 "Get Started Form" (the version live uses): its image,
  // form name and the "schedule" anchor that buttons on the site jump to (#schedule).
  if (containerId) {
    const files = mediaImporter(payload, 'wp-exports/import-log/containers.json', { dry })
    const image = await files.toMedia({ __media: 'https://kanerika.com/wp-content/uploads/2026/11/1-2.webp', alt: 'get started today' })
    const doc = (await payload.findByID({ collection: 'containers', id: containerId, depth: 0 })) as { sections?: Record<string, unknown>[] }
    const sections = (doc.sections ?? []).map((s) =>
      s.blockType === 'contactSection'
        ? { ...s, ...(image ? { image } : {}), formName: 'Contact Form - Get Started Form', buttonLabel: 'Submit Now', anchor: 'schedule' }
        : s,
    )
    console.log(`Container #${containerId}: image ${image ?? '(dry run)'}, anchor #schedule, form name "Contact Form - Get Started Form"`)
    if (!dry) await payload.update({ collection: 'containers', id: containerId, data: { sections } as never, overrideAccess: true })
  }

  // The home page shows the container instead of its own copy of the form.
  if (homeForm && containerId) {
    const sections = (home.sections ?? []).map((s) =>
      s === homeForm ? { blockType: 'container', container: containerId, blockName: 'Get Started form (Reusable Container)' } : s,
    )
    console.log(`Home page #${home.id}: Contact Form section -> Container #${containerId}`)
    if (!dry) await payload.update({ collection: 'pages', id: home.id, data: { sections } as never, overrideAccess: true })
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e?.message ?? e)
    if (e?.data?.errors) console.error(JSON.stringify(e.data.errors, null, 2))
    process.exit(1)
  },
)
