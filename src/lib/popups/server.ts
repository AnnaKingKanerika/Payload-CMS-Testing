import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import { loadElementorLookups } from '@/elementor/lookups'
import { renderElementor } from '@/elementor/render'
import { getHomePage, getLinker, getPayloadClient, resolvePath } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'

import type { PopupContent, PopupLook, PopupRule } from './types'

/**
 * The server side of the popups (collection src/collections/Popups.ts): which popups may open by
 * themselves on a page, and a popup's content, drawn when it is about to open.
 */

type Rel = number | { id: number } | null | undefined
type DocRel = { relationTo: string; value: Rel }
type PathRow = { path?: string | null; children?: boolean | null }
type PopupDoc = {
  id: number
  slug?: string | null
  title?: string | null
  active?: boolean | null
  wpId?: number | null
  content?: SerializedEditorState | null
  form?: unknown
  elementor?: { wpId?: number | null; bodyClasses?: string | null; css?: string | null } | null
  triggers?: {
    onDelay?: boolean | null
    delay?: number | null
    onScroll?: boolean | null
    scroll?: number | null
    onInactivity?: boolean | null
    inactivity?: number | null
    onExit?: boolean | null
    afterForms?: string[] | null
    openSelector?: string | null
  } | null
  display?: {
    showOn?: 'everywhere' | 'selected' | null
    includeDocs?: DocRel[] | null
    includePaths?: PathRow[] | null
    includeTypes?: string[] | null
    includeCategories?: Rel[] | null
    excludeDocs?: DocRel[] | null
    excludePaths?: PathRow[] | null
    excludeTypes?: string[] | null
    excludeCategories?: Rel[] | null
    frequency?: 'always' | 'session' | 'days' | 'once' | null
    days?: number | null
    hideAfterForm?: boolean | null
  } | null
  look?: (Partial<PopupLook> & { css?: string | null }) | null
}

const idOf = (v: Rel): number | null => (typeof v === 'number' ? v : v && typeof v === 'object' ? v.id : null)

/** "/Services/RPA" → "/services/rpa/" */
export const normalPath = (p: string) => {
  const clean = `/${p.split(/[?#]/)[0].split('/').filter(Boolean).join('/')}/`.toLowerCase()
  return clean === '//' ? '/' : clean
}

const pathMatches = (path: string, rows: PathRow[] | null | undefined) =>
  (rows ?? []).some((r) => {
    if (!r?.path) return false
    const want = normalPath(r.path)
    return path === want || (Boolean(r.children) && path.startsWith(want) && path !== want)
  })

/** What a URL shows: the content type, item id and categories, when it is a page / post / etc. */
type Where = { path: string; collection: string | null; id: number | null; categories: number[] }

async function whereIs(path: string): Promise<Where> {
  const out: Where = { path, collection: null, id: null, categories: [] }
  if (path === '/') {
    const home = await getHomePage()
    if (home) Object.assign(out, { collection: 'pages', id: home.id })
    return out
  }
  const r = await resolvePath(path.split('/').filter(Boolean))
  if (r.kind === 'doc') {
    const doc = r.doc as { id: number; categories?: Rel[] | null }
    out.collection = r.collection
    out.id = doc.id
    out.categories = (doc.categories ?? []).map(idOf).filter((n): n is number => n !== null)
  }
  return out
}

function shownOn(p: PopupDoc, at: Where): boolean {
  const d = p.display ?? {}
  const isDoc = (rels: DocRel[] | null | undefined) => (rels ?? []).some((r) => r?.relationTo === at.collection && idOf(r.value) === at.id && at.id !== null)
  const inCats = (rels: Rel[] | null | undefined) => (rels ?? []).some((c) => at.categories.includes(idOf(c) ?? -1))
  const isType = (types: string[] | null | undefined) => Boolean(at.collection && (types ?? []).includes(at.collection))

  if (isDoc(d.excludeDocs) || pathMatches(at.path, d.excludePaths) || isType(d.excludeTypes) || inCats(d.excludeCategories)) return false
  if (d.showOn === 'everywhere') return true
  return isDoc(d.includeDocs) || pathMatches(at.path, d.includePaths) || isType(d.includeTypes) || inCats(d.includeCategories)
}

const hasPageTrigger = (p: PopupDoc) => {
  const t = p.triggers ?? {}
  return Boolean(t.onDelay || t.onScroll || t.onInactivity || t.onExit || t.afterForms?.length || t.openSelector?.trim())
}

const ruleOf = (p: PopupDoc): PopupRule => {
  const t = p.triggers ?? {}
  const d = p.display ?? {}
  return {
    key: p.slug ?? String(p.id),
    delay: t.onDelay ? Math.max(0, Number(t.delay ?? 0)) : null,
    scroll: t.onScroll ? Math.min(100, Math.max(1, Number(t.scroll ?? 50))) : null,
    inactivity: t.onInactivity ? Math.max(1, Number(t.inactivity ?? 15)) : null,
    exit: Boolean(t.onExit),
    afterForms: (t.afterForms ?? []).map((s) => s.trim()).filter(Boolean),
    openSelector: t.openSelector?.trim() || null,
    frequency: d.frequency ?? 'session',
    days: Math.max(1, Number(d.days ?? 1)),
    hideAfterForm: d.hideAfterForm !== false,
  }
}

/** The active popups that may open by themselves (or after a form, or from a CSS selector) on a URL. */
export async function popupsForPath(rawPath: string): Promise<{ rules: PopupRule[]; links: Record<string, string> }> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'popups',
    where: { active: { equals: true } },
    depth: 0,
    limit: 200,
    pagination: false,
    overrideAccess: true,
    select: { slug: true, wpId: true, triggers: true, display: true },
  })
  const popups = docs as unknown as PopupDoc[]
  // Elementor popup ids of the migrated pages' links → popup slugs.
  const links: Record<string, string> = {}
  for (const p of popups) if (p.wpId && p.slug) links[String(p.wpId)] = p.slug
  const candidates = popups.filter(hasPageTrigger)
  if (!candidates.length) return { rules: [], links }
  const at = await whereIs(normalPath(rawPath))
  return { rules: candidates.filter((p) => shownOn(p, at)).map(ruleOf), links }
}

type FormDoc = {
  id: number
  title?: string
  fields?: Record<string, unknown>[]
  submitButtonLabel?: string | null
  confirmationType?: string | null
  confirmationMessage?: SerializedEditorState | null
  redirect?: { type?: string | null; url?: string | null; reference?: { relationTo: string; value: unknown } | null } | null
}

/**
 * Scripts written for WordPress's jQuery (e.g. the e-book popups' name / work-email checks): this
 * site has no jQuery, so they only throw errors. Left out; the work-email rule runs on the server for
 * every form (src/lib/forms/businessEmail.ts).
 */
const withoutJQueryScripts = (html: string) =>
  html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (whole, code: string) => (/\bjQuery\s*[(.]/.test(code) ? '' : whole))

const lexicalHtml = (data: SerializedEditorState | null | undefined) => (data?.root ? convertLexicalToHTML({ data, disableContainer: true }) : '')

/** A popup's content, by slug (or "wp-<Elementor id>"): its HTML, CSS, look and form. */
export async function popupContent(key: string): Promise<PopupContent | null> {
  const payload = await getPayloadClient()
  const wp = key.match(/^wp-(\d+)$/)?.[1]
  const { docs } = await payload.find({
    collection: 'popups',
    where: { and: [{ active: { equals: true } }, wp ? { wpId: { equals: Number(wp) } } : { slug: { equals: key } }] },
    // Images placed in the text need their URL.
    depth: 1,
    limit: 1,
    overrideAccess: true,
  })
  const p = docs[0] as unknown as PopupDoc | undefined
  if (!p) return null

  const { lookups, templates } = await loadElementorLookups(p.content as never, { draft: false })
  const body = withoutJQueryScripts(renderElementor(p.content as never, lookups))
  const elId = p.elementor?.wpId
  const html = elId
    ? `<div class="kc-el ${p.elementor?.bodyClasses ?? ''}"><div class="elementor elementor-${elId}" data-elementor-id="${elId}" data-elementor-type="popup">${body}</div></div>`
    : `<div class="kc-el kc-popup__text">${body}</div>`
  const css = [p.elementor?.css ?? '', ...[...templates.values()].map((t) => t.css ?? ''), p.look?.css ?? ''].join('\n')

  let form: PopupContent['form'] = null
  const f = p.form && typeof p.form === 'object' ? (p.form as FormDoc) : null
  if (f) {
    const linker = await getLinker()
    const ref = f.redirect?.reference
    form = {
      id: f.id,
      name: f.title ?? String(f.id),
      fields: (f.fields ?? []).map((field) =>
        field.blockType === 'message' ? { ...field, message: undefined, htmlString: lexicalHtml(field.message as SerializedEditorState) } : field,
      ) as never,
      submitLabel: f.submitButtonLabel || 'Submit',
      recaptcha: (f as { recaptcha?: boolean | null }).recaptcha !== false,
      confirmationHtml: lexicalHtml(f.confirmationMessage) || '<p>Thank you! We have received your message.</p>',
      redirectTo:
        f.confirmationType !== 'redirect'
          ? null
          : f.redirect?.type === 'reference' && ref && typeof ref.value === 'object'
            ? docPath(linker, ref.relationTo, ref.value as never)
            : f.redirect?.url || null,
    }
  }

  const l = p.look ?? {}
  return {
    key: p.slug ?? String(p.id),
    title: p.title ?? '',
    html,
    css,
    elementor: Boolean(elId),
    form,
    look: {
      width: l.width ?? 640,
      radius: l.radius ?? 16,
      padding: l.padding ?? 0,
      background: l.background || '#ffffff',
      animation: l.animation ?? 'fade',
      position: l.position ?? 'center',
      closeOnBackdrop: l.closeOnBackdrop !== false,
      video: Boolean(l.video),
    },
  }
}
