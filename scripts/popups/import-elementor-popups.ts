/**
 * Imports kanerika.com's published Elementor popups into Manage → Popups, keeping their layout and
 * styling (their own Elementor CSS, reduced to what they use), and sets when / where each opens as
 * on WordPress. Drafts are not imported. Re-running updates the same popups (matched by Elementor id).
 *
 *   npx tsx scripts/popups/import-elementor-popups.ts [--only=91956,163363] [--dry]
 *
 * WordPress is only read (GET, 3 s apart, cached). The Webinar Registration and Booking popup is
 * imported switched off (Active unticked) for the team to turn on.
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

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true])) as Record<string, string | true>
const DRY = Boolean(args.dry)
const LOG = path.resolve(`wp-exports/import-log/elementor-popups${process.env.IMPORT_TARGET ? `.${process.env.IMPORT_TARGET}` : ''}.json`)

type Ref = { collection: 'pages' | 'webinars'; wpId: number }

/** What each popup was on WordPress (display conditions and triggers, read from kanerika.com). */
type Plan = {
  wpId: number
  /** A live page whose HTML holds the popup's markup. */
  page: string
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
    frequency: 'always' | 'session' | 'days' | 'once'
    days?: number
    hideAfterForm?: boolean
  }
  video?: boolean
}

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
      excludeDocs: [10582, 102038, 112832, 185883, 185955, 185989, 200357, 200777].map((wpId) => ({ collection: 'pages', wpId })),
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

async function main() {
  const payload = await getPayload({ config })
  const only = typeof args.only === 'string' ? new Set(args.only.split(',').map(Number)) : null
  const media = mediaResolver(payload, DRY)
  const log: Record<string, unknown> = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {}
  const save = () => (fs.mkdirSync(path.dirname(LOG), { recursive: true }), fs.writeFileSync(LOG, JSON.stringify(log, null, 1)))

  for (const plan of PLANS.filter((p) => !only || only.has(p.wpId))) {
    console.log(`\n== Popup #${plan.wpId} (from ${plan.page})`)
    try {
      const tpl = await elementorTemplate(plan.wpId)
      if (!tpl?.data.length) throw new Error('no Elementor data')
      const tplFile = JSON.parse(fs.readFileSync(path.resolve(`wp-exports/elementor-templates/tpl-${plan.wpId}.json`), 'utf8')) as {
        status?: string
        meta?: { _elementor_page_settings?: Record<string, unknown> | string }
      }
      if (tplFile.status && tplFile.status !== 'publish') throw new Error(`not published (${tplFile.status})`)
      const rawSettings = tplFile.meta?._elementor_page_settings
      const settings = (typeof rawSettings === 'string' ? {} : (rawSettings ?? {})) as Record<string, any>

      const html = await originalHtml(plan.page)
      const doc = new JSDOM(html).window.document
      const el = doc.querySelector(`[data-elementor-type="popup"][data-elementor-id="${plan.wpId}"]`)
      if (!el) throw new Error(`popup markup not found on ${plan.page}`)
      const live = JSON.parse(el.getAttribute('data-elementor-settings') || '{}') as Record<string, any>
      const markup = el.outerHTML
      // The kit's global colours and fonts apply through these wrapper classes.
      const wrapperClasses = ['elementor-default', 'elementor-kit-6']
      // Only the popup's own CSS (its post-<id>.css): the shared Elementor files (public/elementor/
      // base-pre.css, base-post.css), loaded with every popup, hold the rest, as for the pages.
      const own = segmentSheets(await pageSheets(html), [plan.wpId]).page
      const rawCss = purgeSheets(own, markup, wrapperClasses, false)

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
          includeCategories: [],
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
