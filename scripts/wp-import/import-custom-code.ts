/**
 * Elementor → Custom Code (kanerika.com) into Manage → Custom Code, with the decision for each
 * snippet (checked 8 Dec 2026 against the migrated pages and the new site's own code):
 *   - on, where the pages that use it are (or the whole site, as on WordPress)
 *   - off, when the new site already does it, when no page uses it, or when it waits for a decision
 *     (trackers: "trackers later")
 * The Org Schema goes to Plugins → SEO Settings → Schema (site-wide schema code) instead, if that is
 * still empty. Snippets are matched by their WordPress ID: running again updates them, and keeps an
 * editor's own switch, pages and notes unless --reset is given.
 *
 * Read-only on WordPress. Dry run by default; --write saves.
 *   npx tsx scripts/wp-import/import-custom-code.ts [--write] [--reset]
 */
import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'

import { SEO_SETTINGS_SLUG } from '../../src/globals/SeoSettings'
import { wpGet } from './wp'

const WRITE = process.argv.includes('--write')
const RESET = process.argv.includes('--reset')

type Decision = { active: boolean; showOn?: 'all' | 'include' | 'exclude'; paths?: string[]; notes: string; toSiteSchema?: boolean }

const TRACKER = 'Tracking code: off until trackers are switched on for the new site (go-live decision: trackers later).'

const DECISIONS: Record<number, Decision> = {
  // Tracking
  156773: { active: false, notes: TRACKER },
  65131: { active: false, notes: TRACKER },
  185858: { active: false, notes: TRACKER },
  165780: { active: false, notes: TRACKER },
  165598: { active: false, notes: TRACKER },
  165323: {
    active: false,
    notes: `${TRACKER} Also needs a change before use: it waits for Elementor's jQuery "submit_success" event, which the new site's forms do not send.`,
  },
  185867: { active: false, notes: 'Not needed: the new site saves the page address and UTM / gclid with every form entry itself.' },
  // Schema
  156780: { active: false, toSiteSchema: true, notes: 'Moved to Plugins → SEO Settings → Schema (site-wide schema code), where it is on every page.' },
  156782: {
    active: false,
    notes: 'Off on kanerika.com too: this schema is not on any of its 227 pages (checked 8 Dec 2026). Switch on, or paste into a page\'s Schema code box, to use it.',
  },
  108290: { active: false, notes: 'Not needed: the new site writes one FAQPage schema per page itself (FAQ blocks and FAQ box together).' },
  // Widgets and page code
  173679: { active: true, showOn: 'all', notes: 'AnyChat chat widget, on every page as on kanerika.com; loads on the first scroll, tap or key press.' },
  163171: {
    active: false,
    notes: 'Not needed: the blog posts\' "Add to Preferred Sources" button is built in; the rest of this snippet only tuned WordPress font files.',
  },
  114964: { active: false, notes: 'Not needed: the voice-to-text button on form message boxes is built into the new site.' },
  82831: { active: true, showOn: 'include', paths: ['/product/flip/ap-automation/', '/product/flip/data-ops/'], notes: 'Styles and sticky heading of the FLIP AP Automation page (Data Ops uses its orange text style).' },
  82315: { active: true, showOn: 'include', paths: ['/fabcon-2025/'], notes: 'Styles of the FabCon offer bar.' },
  79930: { active: true, showOn: 'include', paths: ['/product/susan/', '/product/mike/', '/product/alan/'], notes: 'Plays the product videos on mouse-over (AI agent pages).' },
  90271: { active: true, showOn: 'include', paths: ['/product/susan/', '/product/mike/', '/product/alan/'], notes: 'Work-email check of the AI agent upload form.' },
  90126: { active: true, showOn: 'include', paths: ['/newsletter/', '/fabcon-2025/'], notes: 'Work-email check of the newsletter sign-up form.' },
  // Already built into the new site, or nothing uses it
  115790: { active: false, notes: 'Not needed: the Back to Top button is built into the new site.' },
  110212: { active: false, notes: 'Not needed: FAQ pages (10 questions a page, Previous / Next) are built into the new site.' },
  57066: { active: false, notes: 'Not needed: the new site\'s forms check names and work emails themselves. Needed jQuery, which the new site does not load.' },
  120020: { active: false, notes: 'Not needed: no migrated page has the ".list-taxonomy" filter it changes.' },
  87979: { active: false, notes: 'Not needed: no migrated page has the ".blog_services_filter" it changes.' },
  56542: { active: false, notes: 'Not needed: no migrated page has the ".alpha-list" glossary menu it changes.' },
  57670: { active: false, notes: 'Not needed: it changes Elementor\'s jQuery SmartMenus, which the new site does not use.' },
}

type Snippet = { id: number; status: string; title: { rendered: string }; meta: { _elementor_code?: string; _elementor_location?: string; _elementor_priority?: number } }

const decode = (s: string) =>
  s.replace(/&#8211;/g, '–').replace(/&#8217;/g, '’').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))

const LOCATION: Record<string, 'head' | 'body_start' | 'body_end'> = {
  elementor_head: 'head',
  elementor_body_start: 'body_start',
  elementor_body_end: 'body_end',
}

const payload = await getPayload({ config })
console.log(`Database: ${(process.env.DATABASE_URL || process.env.DATABASE_URI || '').replace(/^.*@/, '').replace(/[/:].*/, '')}`)
console.log(WRITE ? 'WRITE: saving' : 'DRY RUN: nothing is saved (add --write to save)')

const { body } = await wpGet<Snippet[]>('/wp-json/wp/v2/elementor_snippet?per_page=100&context=edit&status=any')
let created = 0
let updated = 0
for (const s of body.sort((a, b) => (a.status === b.status ? 0 : a.status === 'publish' ? -1 : 1))) {
  const title = decode(s.title.rendered)
  const draft = s.status !== 'publish'
  const d: Decision = draft ? { active: false, notes: 'Draft on kanerika.com (not used there).' } : (DECISIONS[s.id] ?? { active: false, notes: 'Not reviewed yet.' })
  const data = {
    title,
    code: s.meta._elementor_code ?? '',
    location: LOCATION[s.meta._elementor_location ?? ''] ?? 'body_end',
    priority: Math.min(10, Math.max(1, Number(s.meta._elementor_priority) || 1)),
    wpId: s.id,
  }
  const choice = { active: d.active, showOn: d.showOn ?? 'all', paths: (d.paths ?? []).join('\n'), notes: d.notes }
  const existing = await payload.find({ collection: 'custom-code', where: { wpId: { equals: s.id } }, limit: 1, depth: 0, overrideAccess: true })
  const doc = existing.docs[0]
  console.log(`${d.active ? 'ON ' : 'off'} ${String(s.id).padStart(6)} ${doc ? 'update' : 'create'}  ${title}${d.showOn === 'include' ? `  → ${d.paths?.join(', ')}` : d.active ? '  → entire site' : ''}`)
  if (!WRITE) continue
  if (doc) {
    await payload.update({ collection: 'custom-code', id: doc.id, data: (RESET ? { ...data, ...choice } : data) as never, overrideAccess: true })
    updated++
  } else {
    await payload.create({ collection: 'custom-code', data: { ...data, ...choice } as never, overrideAccess: true })
    created++
  }
}

// Org Schema → SEO Settings → Schema (only when nothing is there yet).
const org = body.find((s) => DECISIONS[s.id]?.toSiteSchema)
if (org) {
  const seo = (await payload.findGlobal({ slug: SEO_SETTINGS_SLUG, depth: 0, overrideAccess: true })) as { siteSchema?: string | null }
  if (seo.siteSchema?.trim()) console.log('\nSEO Settings → Schema already has code: Org Schema not copied.')
  else {
    console.log(`\nSEO Settings → Schema ← "${decode(org.title.rendered)}"`)
    if (WRITE) await payload.updateGlobal({ slug: SEO_SETTINGS_SLUG, data: { siteSchema: (org.meta._elementor_code ?? '').trim() } as never, overrideAccess: true })
  }
}
console.log(`\n${body.length} snippets: ${WRITE ? `${created} created, ${updated} updated` : 'nothing saved'}.`)
process.exit(0)
