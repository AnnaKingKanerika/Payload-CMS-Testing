import { getPayloadClient } from '@/lib/site/data'

import type { Lookups, MediaInfo, TemplateInfo } from './render'

type Content = Parameters<typeof import('./render').renderElementor>[0]
type TemplateDoc = { id: number; _status?: string; templateType?: string; block?: { content?: Content; elementor?: { wpId?: number | null; css?: string | null } | null } | null }

export const idOf = (v: unknown): number | null =>
  typeof v === 'number' ? v : v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'number' ? (v as { id: number }).id : null

/** Media and Reuse Template ids used anywhere in a layout (any depth). */
function collect(value: unknown, media: Set<number>, templates: Set<number>) {
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) return value.forEach((v) => collect(v, media, templates))
  const o = value as Record<string, unknown>
  if (o.type === 'block' && o.fields && typeof o.fields === 'object') {
    const f = o.fields as Record<string, unknown>
    const image = idOf(f.image)
    if (image) media.add(image)
    const template = idOf(f.template)
    if (template) templates.add(template)
    for (const it of (f.items as { image?: unknown }[] | undefined) ?? []) {
      const i = idOf(it?.image)
      if (i) media.add(i)
    }
  }
  for (const v of Object.values(o)) collect(v, media, templates)
}

/**
 * What a layout needs to be drawn (src/elementor/render.ts): the Reuse Templates its "Template"
 * widgets use (and the templates / media those use in turn) and its media, each loaded in one query.
 * Used by migrated pages (ElementorContent) and by popups.
 */
export async function loadElementorLookups(content: Content, opts: { draft: boolean; pageTitle?: string | null }) {
  const { draft, pageTitle } = opts
  const payload = await getPayloadClient()
  const mediaIds = new Set<number>()
  const templateIds = new Set<number>()
  collect(content, mediaIds, templateIds)

  // Templates (and the templates / media they use in turn).
  const templates = new Map<number, TemplateInfo & { css?: string | null }>()
  let pending = [...templateIds]
  while (pending.length) {
    const { docs } = await payload.find({ collection: 'reuse-templates', where: { id: { in: pending } }, depth: 0, limit: pending.length, draft, overrideAccess: true })
    pending = []
    for (const d of docs as unknown as TemplateDoc[]) {
      if (d.templateType !== 'block' || (!draft && d._status !== 'published')) continue
      templates.set(d.id, { content: d.block?.content, wpId: d.block?.elementor?.wpId, css: d.block?.elementor?.css })
      const more = new Set<number>()
      collect(d.block?.content, mediaIds, more)
      for (const t of more) if (!templates.has(t) && !templateIds.has(t)) (templateIds.add(t), pending.push(t))
    }
  }

  const media = new Map<number, MediaInfo>()
  if (mediaIds.size) {
    const { docs } = await payload.find({ collection: 'media', where: { id: { in: [...mediaIds] } }, depth: 0, limit: mediaIds.size, overrideAccess: true })
    for (const d of docs as unknown as { id: number; url?: string | null; alt?: string | null; width?: number | null; height?: number | null }[]) {
      if (d.url) media.set(d.id, { url: d.url, alt: d.alt, width: d.width, height: d.height })
    }
  }

  const lookups = {
    pageTitle,
    media: (v: unknown) => {
      const id = idOf(v)
      return id ? (media.get(id) ?? null) : null
    },
    template: (v: unknown) => {
      const id = idOf(v)
      return id ? (templates.get(id) ?? null) : null
    },
  }
  return { lookups: lookups as Lookups, templates }
}
