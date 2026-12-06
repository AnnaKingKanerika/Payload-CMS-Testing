/**
 * Imports kanerika.com's Elementor popups into Manage → Popups, keeping their layout and styling
 * (their own Elementor CSS, reduced to what they use), and sets when / where each opens as on
 * WordPress. Re-running updates the same popups (matched by Elementor id).
 *
 *   npx tsx scripts/popups/import-elementor-popups.ts [--only=91956,163363] [--dry]
 *
 * Drafts (never published on WordPress, so no page shows their markup and they have no Elementor
 * CSS file) are drawn from their saved Elementor data by draft-render.ts, borrowing the real CSS of
 * published popup elements styled the same way. Drafts, the Webinar Registration and Booking popup
 * and the Contact Us message (its page no longer exists) are imported switched off (Active
 * unticked) for the team to check and turn on. WordPress is only read (GET, 3 s apart, cached).
 */
import 'dotenv/config'

import config from '@payload-config'
import { JSDOM } from 'jsdom'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload, type Payload } from 'payload'

import { cssClassSet, mediaResolver, saveFont } from '../pages/elementor/assets'
import { convertTree, elementorTemplate, type ConvertContext } from '../pages/elementor/convert'
import { localizeAssets, pageSheets, purgeSheets, segmentSheets } from '../pages/elementor/css'
import { originalHtml } from '../pages/elementor/live'
import { type Donor, type ElNode, renderDraft } from './draft-render'

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true])) as Record<string, string | true>
const DRY = Boolean(args.dry)
const LOG = path.resolve(`wp-exports/import-log/elementor-popups${process.env.IMPORT_TARGET ? `.${process.env.IMPORT_TARGET}` : ''}.json`)

type Ref = { collection: 'pages' | 'webinars'; wpId: number }

/** What each popup was on WordPress (display conditions and triggers, read from kanerika.com). */
type Plan = {
  wpId: number
  /** A live page whose HTML holds the popup's markup (none for drafts). */
  page?: string
  /** Not on any WordPress page: drawn from its Elementor data (draft-render.ts). */
  draft?: boolean
  slug: string
  active: boolean
  triggers?: { onDelay?: boolean; delay?: number; onScroll?: boolean; scroll?: number; onInactivity?: boolean; inactivity?: number; afterForms?: string[]; openSelector?: string }
  display: {
    showOn: 'everywhere' | 'selected'
    includeDocs?: Ref[]
    includePaths?: { path: string; children?: boolean }[]
    excludeDocs?: Ref[]
    excludePaths?: { path: string; children?: boolean }[]
    excludeTypes?: string[]
    excludeCategoryWpIds?: number[]
    includeCategoryWpIds?: number[]
    frequency: 'always' | 'session' | 'days' | 'once'
    days?: number
    hideAfterForm?: boolean
  }
  video?: boolean
}

const WEBINAR_TRIGGERS: Plan['triggers'] = { onDelay: true, delay: 12, onScroll: true, scroll: 50, onInactivity: true, inactivity: 8 }
const WEBINAR_DISPLAY: Plan['display'] = { showOn: 'everywhere', excludeTypes: ['webinars'], excludeCategoryWpIds: [882], frequency: 'days', days: 1, hideAfterForm: true }

const PLANS: Plan[] = [
  // Opened by "Watch video" links on the service pages (and their location pages).
  { wpId: 91956, page: '/services/rpa/', slug: 'casestudies-video-popup', active: true, display: { showOn: 'selected', frequency: 'always' }, video: true },
  { wpId: 163363, page: '/services/rpa/', slug: 'service-video-popup', active: true, display: { showOn: 'selected', frequency: 'always' }, video: true },
  // Opened by the video button on FLIP Data Ops.
  { wpId: 83083, page: '/product/flip/data-ops/', slug: 'flip-youtube', active: true, display: { showOn: 'selected', frequency: 'always' }, video: true },
  // Whole site, minus some pages, webinars and the Events and Webinars posts. 12 s / 50 % scroll /
  // 8 s idle, at most once a day. Imported OFF (the team turns it on).
  {
    wpId: 167797,
    page: '/',
    slug: 'webinar-registration-and-booking-popup',
    active: false,
    triggers: { onDelay: true, delay: 12, onScroll: true, scroll: 50, onInactivity: true, inactivity: 8, openSelector: '#open_contact_popuo' },
    display: {
      showOn: 'everywhere',
      excludeDocs: [10582, 102038, 112832, 185883, 185955, 185989, 200357, 200777].map((wpId) => ({ collection: 'pages' as const, wpId })),
      excludePaths: [{ path: '/events-and-webinars/' }],
      excludeTypes: ['webinars'],
      excludeCategoryWpIds: [882],
      frequency: 'days',
      days: 1,
      hideAfterForm: true,
    },
  },
  // After the FLIP Support form is sent.
  {
    wpId: 156823,
    page: '/product/flip/support/',
    slug: 'flip-support-page-confirmation-popup',
    active: true,
    triggers: { afterForms: ['FLIP Support Page'] },
    display: { showOn: 'selected', includeDocs: [{ collection: 'pages', wpId: 156333 }], frequency: 'always', hideAfterForm: false },
  },
  // After the FABCON 2025 dinner form is sent (by URL: the webinar may be imported later).
  {
    wpId: 86037,
    page: '/events-and-webinars/fabcon-happy-hours/',
    slug: 'dinner-at-fabcon-2025-confirmation',
    active: true,
    triggers: { afterForms: ['Exclusive Business Dinner at FABCON 2025'] },
    display: { showOn: 'selected', includePaths: [{ path: '/events-and-webinars/fabcon-happy-hours/' }], frequency: 'always', hideAfterForm: false },
  },
  // Shown on page 79022, which no longer exists on WordPress: never shown there today.
  { wpId: 79033, draft: true, slug: 'contact-us-page-message', active: false, display: { showOn: 'selected', frequency: 'always' } },

  // ---- Drafts (all imported OFF). Where / when they open follows their WordPress display
  // conditions as far as Popups can express them (post tags and services tags cannot be chosen).
  // Copies of the Webinar Registration and Booking popup: its triggers and timing.
  {
    wpId: 193156,
    draft: true,
    slug: 'webinar-registration-and-booking-popup-duplicate',
    active: false,
    triggers: WEBINAR_TRIGGERS,
    display: { ...WEBINAR_DISPLAY, excludeDocs: [10582, 102038, 112832, 185883, 185955, 185989].map((wpId) => ({ collection: 'pages', wpId })) },
  },
  // Blog posts (category Blogs; on WordPress also posts tagged 95, 207, 1025).
  {
    wpId: 167793,
    draft: true,
    slug: 'ai-powered-asset-intelligence-webinar-popup',
    active: false,
    triggers: WEBINAR_TRIGGERS,
    display: { showOn: 'selected', includeCategoryWpIds: [16], frequency: 'days', days: 1, hideAfterForm: true },
  },
  {
    wpId: 136072,
    draft: true,
    slug: 'multipopup-carousel',
    active: false,
    triggers: WEBINAR_TRIGGERS,
    display: { ...WEBINAR_DISPLAY, excludeDocs: [10582, 102038, 112832].map((wpId) => ({ collection: 'pages', wpId })) },
  },
  {
    wpId: 134162,
    draft: true,
    slug: 'ms-booking-popup',
    active: false,
    triggers: WEBINAR_TRIGGERS,
    display: { ...WEBINAR_DISPLAY, excludeDocs: [10582, 102038, 112832, 185883, 185955, 185989, 200357].map((wpId) => ({ collection: 'pages', wpId })) },
  },
  // Whole site except two pages (WordPress also listed webinars and the Events and Webinars posts).
  {
    wpId: 92775,
    draft: true,
    slug: 'webinar-popup-ai-powered-digital-twins',
    active: false,
    triggers: WEBINAR_TRIGGERS,
    display: { showOn: 'everywhere', excludeDocs: [10582, 144438].map((wpId) => ({ collection: 'pages', wpId })), frequency: 'days', days: 1, hideAfterForm: true },
  },
  // eBook / datasheet download forms on chosen service pages (WordPress also used services tags).
  { wpId: 91378, draft: true, slug: 'data-analytics-service-popup', active: false, display: { showOn: 'selected', includeDocs: [89113, 39911].map((wpId) => ({ collection: 'pages' as const, wpId })), frequency: 'always', hideAfterForm: true } },
  { wpId: 89875, draft: true, slug: 'data-governance-popup', active: false, display: { showOn: 'selected', includeDocs: [87040, 87493].map((wpId) => ({ collection: 'pages' as const, wpId })), frequency: 'always', hideAfterForm: true } },
  { wpId: 88088, draft: true, slug: 'datasheet-form-popup', active: false, display: { showOn: 'selected', frequency: 'always' } },
  {
    wpId: 54080,
    draft: true,
    slug: 'drive-business-transformation-with-ai-agents',
    active: false,
    display: { showOn: 'selected', includeDocs: [91886, 85728].map((wpId) => ({ collection: 'pages' as const, wpId })), frequency: 'always', hideAfterForm: true },
  },
]

/** Published popups whose real CSS and shortcode markup the drafts borrow. */
const DONORS = [
  { wpId: 167797, page: '/' },
  { wpId: 156823, page: '/product/flip/support/' },
  { wpId: 86037, page: '/events-and-webinars/fabcon-happy-hours/' },
]

const ANIMATIONS: Record<string, string> = { slideInUp: 'slideUp', fadeIn: 'fade', zoomIn: 'zoom', none: 'none' }

async function idsOf(payload: Payload, refs: Ref[] | undefined) {
  const out: { relationTo: string; value: number }[] = []
  for (const r of refs ?? []) {
    const doc = (await payload.find({ collection: r.collection, where: { wpId: { equals: r.wpId } }, depth: 0, limit: 1, draft: true, overrideAccess: true })).docs[0] as { id: number } | undefined
    if (doc) out.push({ relationTo: r.collection, value: doc.id })
    else console.log(`    ! ${r.collection} #${r.wpId} is not in the CMS: left out`)
  }
  return out
}

async function categoryIds(payload: Payload, wpIds: number[] | undefined) {
  if (!wpIds?.length) return []
  const { docs } = await payload.find({ collection: 'categories', where: { wpId: { in: wpIds } }, depth: 0, limit: wpIds.length, overrideAccess: true })
  return (docs as { id: number }[]).map((d) => d.id)
}

let donorCache: (Donor & { markup: string })[] | null = null
/** The published donor popups: their Elementor data, own CSS and rendered markup. */
async function donors() {
  if (donorCache) return donorCache
  donorCache = []
  for (const d of DONORS) {
    const tpl = await elementorTemplate(d.wpId)
    const html = await originalHtml(d.page)
    const el = new JSDOM(html).window.document.querySelector(`[data-elementor-type="popup"][data-elementor-id="${d.wpId}"]`)
    if (!tpl || !el) throw new Error(`donor popup #${d.wpId} not found on ${d.page}`)
    const css = segmentSheets(await pageSheets(html), [d.wpId]).page.map((x) => x.css).join('\n')
    donorCache.push({ postId: d.wpId, tree: tpl.data as ElNode[], css, markup: el.outerHTML })
  }
  return donorCache
}

/** A shortcode's output as a published popup shows it (the booking calendar), with the draft's height. */
function donorShortcode(code: string): string | null {
  const tag = code.match(/^\[(\w+)/)?.[1]
  const height = code.match(/height="(\d+)"/)?.[1]
  for (const d of donorCache ?? []) {
    const find = (ns: ElNode[]): ElNode | undefined => {
      for (const n of ns) {
        if (n.widgetType === 'shortcode' && String(n.settings?.shortcode ?? '').startsWith(`[${tag}`)) return n
        const f = find(n.elements ?? [])
        if (f) return f
      }
    }
    const n = find(d.tree)
    if (!n) continue
    const el = new JSDOM(d.markup).window.document.querySelector(`[data-id="${n.id}"] .elementor-shortcode`)
    if (!el) continue
    const was = String(n.settings?.shortcode).match(/height="(\d+)"/)?.[1]
    let out = el.innerHTML
    if (was && height && was !== height) out = out.replace(new RegExp(`data-height="${was}"`, 'g'), `data-height="${height}"`).replace(new RegExp(`height:\s*${was}px`, 'g'), `height:${height}px`)
    return out
  }
  return null
}

async function main() {
  const payload = await getPayload({ config })
  const only = typeof args.only === 'string' ? new Set(args.only.split(',').map(Number)) : null
  const media = mediaResolver(payload, DRY)
  const log: Record<string, unknown> = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {}
  const save = () => (fs.mkdirSync(path.dirname(LOG), { recursive: true }), fs.writeFileSync(LOG, JSON.stringify(log, null, 1)))

  for (const plan of PLANS.filter((p) => !only || only.has(p.wpId))) {
    console.log(`\n== Popup #${plan.wpId} (${plan.draft ? 'draft' : `from ${plan.page}`})`)
    try {
      const tpl = await elementorTemplate(plan.wpId)
      if (!tpl?.data.length) throw new Error('no Elementor data')
      const tplFile = JSON.parse(fs.readFileSync(path.resolve(`wp-exports/elementor-templates/tpl-${plan.wpId}.json`), 'utf8')) as {
        status?: string
        meta?: { _elementor_page_settings?: Record<string, unknown> | string }
      }
      if (!plan.draft && tplFile.status && tplFile.status !== 'publish') throw new Error(`not published (${tplFile.status})`)
      const rawSettings = tplFile.meta?._elementor_page_settings
      const settings = (typeof rawSettings === 'string' ? {} : (rawSettings ?? {})) as Record<string, any>
      // The kit's global colours and fonts apply through these wrapper classes.
      const wrapperClasses = ['elementor-default', 'elementor-kit-6']

      let live: Record<string, any> = {}
      let markup: string
      let rawCss: string
      if (plan.draft) {
        const drawn = renderDraft(tpl.data as ElNode[], { postId: plan.wpId, donors: await donors(), shortcode: donorShortcode })
        markup = drawn.html
        rawCss = drawn.css
        console.log(`   drawn from its Elementor data: CSS of ${drawn.lent} elements from published popups, ${drawn.written} written from settings`)
      } else {
        const html = await originalHtml(plan.page!)
        const doc = new JSDOM(html).window.document
        const el = doc.querySelector(`[data-elementor-type="popup"][data-elementor-id="${plan.wpId}"]`)
        if (!el) throw new Error(`popup markup not found on ${plan.page}`)
        live = JSON.parse(el.getAttribute('data-elementor-settings') || '{}') as Record<string, any>
        markup = el.outerHTML
        // Only the popup's own CSS (its post-<id>.css): the shared Elementor files (public/elementor/
        // base-pre.css, base-post.css), loaded with every popup, hold the rest, as for the pages.
        const own = segmentSheets(await pageSheets(html), [plan.wpId]).page
        rawCss = purgeSheets(own, markup, wrapperClasses, false)
      }

      const warnings: string[] = []
      const stats: Record<string, number> = {}
      const ctx: ConvertContext = {
        payload,
        media,
        cssClasses: cssClassSet(rawCss),
        warnings,
        stats,
        // Template widgets: the Reuse Template made by the page import (or skipped when missing).
        template: async (tid) => {
          const found = await payload.find({ collection: 'reuse-templates', where: { 'block.elementor.wpId': { equals: tid } }, depth: 0, limit: 1, draft: true })
          if (!found.docs[0]) warnings.push(`template #${tid} is not imported`)
          return (found.docs[0] as { id: number } | undefined)?.id ?? null
        },
      }
      const scope = new JSDOM(markup).window.document
      const content = await convertTree(tpl.data, scope, ctx)
      const css = await localizeAssets(rawCss, saveFont, async (url) => (await media(url))?.url ?? null)

      const width = Number(settings.width?.size) || (plan.video ? 960 : 640)
      const radius = settings.border_radius?.top !== undefined ? Number(settings.border_radius.top) || 0 : plan.video ? 0 : 16
      const d = plan.display
      const data = {
        title: tpl.title,
        slug: plan.slug,
        active: plan.active,
        wpId: plan.wpId,
        content,
        elementor: { wpId: plan.wpId, bodyClasses: wrapperClasses.join(' '), css },
        triggers: { onDelay: false, onScroll: false, onInactivity: false, onExit: false, afterForms: [], openSelector: '', ...plan.triggers },
        display: {
          showOn: d.showOn,
          includeDocs: await idsOf(payload, d.includeDocs),
          includePaths: d.includePaths ?? [],
          includeTypes: [],
          includeCategories: await categoryIds(payload, d.includeCategoryWpIds),
          excludeDocs: await idsOf(payload, d.excludeDocs),
          excludePaths: d.excludePaths ?? [],
          excludeTypes: d.excludeTypes ?? [],
          excludeCategories: await categoryIds(payload, d.excludeCategoryWpIds),
          frequency: d.frequency,
          days: d.days ?? 1,
          hideAfterForm: d.hideAfterForm ?? false,
        },
        look: {
          width,
          radius,
          padding: 0,
          background: plan.video ? '#000000' : String(settings.background_color || '#ffffff'),
          animation: ANIMATIONS[String(live.entrance_animation ?? settings.entrance_animation ?? '')] ?? 'fade',
          position: 'center',
          closeOnBackdrop: (live.prevent_close_on_background_click ?? settings.prevent_close_on_background_click) !== 'yes',
          video: Boolean(plan.video),
        },
      }
      const kb = Math.round(css.length / 102.4) / 10
      if (DRY) {
        console.log(`   dry: "${tpl.title}" ${stats.containers ?? 0} containers, CSS ${kb} KB, look ${JSON.stringify(data.look)}${warnings.length ? `; warnings: ${warnings.join('; ')}` : ''}`)
        continue
      }
      const existing = (await payload.find({ collection: 'popups', where: { wpId: { equals: plan.wpId } }, depth: 0, limit: 1, overrideAccess: true })).docs[0] as { id: number } | undefined
      const saved = existing
        ? await payload.update({ collection: 'popups', id: existing.id, data: data as never, overrideAccess: true })
        : await payload.create({ collection: 'popups', data: data as never, overrideAccess: true })
      log[plan.wpId] = { wpId: plan.wpId, status: 'saved', cmsId: (saved as { id: number }).id, slug: plan.slug, active: plan.active, cssKB: kb, warnings: warnings.length ? warnings : undefined }
      console.log(`   saved #${(saved as { id: number }).id} "${tpl.title}" (${plan.active ? 'active' : 'OFF'}): CSS ${kb} KB${warnings.length ? `; ${warnings.join('; ')}` : ''}`)
    } catch (e) {
      log[plan.wpId] = { wpId: plan.wpId, status: 'failed', reason: e instanceof Error ? e.message : String(e) }
      console.log(`   FAILED: ${e instanceof Error ? e.message : e}`)
    }
    save()
  }
  process.exit(0)
}

main().catch((e) => {
  console.error('ERR', e instanceof Error ? e.stack : e)
  process.exit(1)
})
