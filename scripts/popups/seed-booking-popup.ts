/**
 * Creates (or updates) the "Booking and Registration" popup in Reuse Templates → Popups, with the
 * content of kanerika.com's Elementor popup 167797 "Webinar Registration and Booking Popup"
 * (wp-exports/elementor-templates/tpl-167797.json): photo, results, client logos, the location-based
 * booking calendar. Webinar slides are not set here: editors tick "Show as a popup slide" on
 * On-Going webinars (Webinars → Popup Slide); each uses that webinar's own Register form.
 * Images are found by file name, so it works on any database.
 *
 *   npx tsx scripts/popups/seed-booking-popup.ts          (add --dry to only print)
 */
import 'dotenv/config'

import config from '@payload-config'
import { getPayload } from 'payload'

const SLUG = 'booking-and-registration'
// The same photo; databases imported in parts hold it under one of these names.
const PHOTO = ['PopUp-Book-a-meeting-wo-text.jpg', 'PopUp-Book-a-meeting-wo-text-1.jpg', 'PopUp-Book-a-meeting-wo-text-2.jpg']
// In the order of the Elementor logo carousel.
const LOGOS = ['SSMH_Logo_svg-1.svg', 'Haulhub.svg', 'The-wonderful-company.svg', 'Fortegra.svg', 'Ahava.svg', 'Alteryx.svg', 'Trax.svg', 'Sealink.svg', 'Kroger.svg', 'Allen.svg', 'ABX-1.svg', 'ABX.svg']

// The address rules of the Elementor popup's display conditions.
const EXCLUDE = [
  '/careers/',
  '/schedule-a-free-consultation/',
  '/ai-maturity-assessment/',
  '/ai-consulting-services/',
  '/ai-strategy-services/',
  '/agentic-ai-services/',
  '/llm-development-services/',
  '/rag-development-services/',
  '/events-and-webinars/*',
]

async function main() {
  const dry = process.argv.includes('--dry')
  const payload = await getPayload({ config })
  const mediaId = async (filename: string) =>
    (await payload.find({ collection: 'media', where: { filename: { equals: filename } }, limit: 1, depth: 0 })).docs[0]?.id ?? null

  const logos = (await Promise.all(LOGOS.map(mediaId))).filter((x): x is number => typeof x === 'number')
  const data = {
    title: 'Booking and Registration',
    slug: SLUG,
    generateSlug: false,
    active: true,
    booking: {
      show: true,
      order: 1,
      photo: (await Promise.all(PHOTO.map(mediaId))).find((x) => x !== null) ?? null,
      stats: [
        { value: '$1.2M', text: 'Average Annual Cost Savings in Logistics Operations' },
        { value: '50%', text: 'Faster Time-to-market for Fintech and Healthtech products' },
        { value: '28%', text: 'Boost in Customer Retention in Retail and E-commerce' },
        { value: '30%', text: 'Reduction in Project Timelines for Pharmaceutical Firms' },
      ],
      logos,
    },
    webinar: { subheading: 'Limited seats available! Register Now' },
    on_load: { on: true, delay: 12 },
    frequency: 'session' as const,
    selector: '#open_contact_popuo',
    exclude: EXCLUDE.join('\n'),
  }
  console.log({ photo: data.booking.photo, logos: `${logos.length}/${LOGOS.length}` })
  if (!data.booking.photo || logos.length !== LOGOS.length) throw new Error('Missing images: upload them to Media first.')
  if (dry) return process.exit(0)

  const existing = (await payload.find({ collection: 'popups', where: { slug: { equals: SLUG } }, limit: 1, depth: 0 })).docs[0]
  const doc = existing ? await payload.update({ collection: 'popups', id: existing.id, data }) : await payload.create({ collection: 'popups', data })
  console.log(`${existing ? 'Updated' : 'Created'} popup #${doc.id} "${doc.title}" → #popup-${SLUG}`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
