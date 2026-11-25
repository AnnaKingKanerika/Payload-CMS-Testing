import Link from 'next/link'
import React from 'react'
import type { Where } from 'payload'

import type { Media as MediaType } from '@/payload-types'
import { getLinker, getPayloadClient, getSiteTemplates, isPreview, latest } from '@/lib/site/data'
import { docPath, termPath, type Linker } from '@/lib/site/routes'
import type { ArchivesProps, CalendarProps, LatestPostsProps, PageListProps, RssProps, TagCloudProps, TermsListProps } from '@/blocks/widgets/previews'
import { type CustomHtmlProps, SocialIconsBlock, type SocialIconsProps } from '@/blocks/widgets/static'

import { formatDate } from '../blocks'
import { mediaURL } from '../Media'
import { HtmlWithScripts, TermDropdown } from './client'
import { readFeed } from './rss'

/*
 * Website side of the widget blocks (src/blocks/library/widgets.ts) whose content comes from the
 * site's data. RichText.tsx draws these blocks with the components below; the editor shows the
 * registry's preview instead. Links use the site's URL rules (routes.ts), so they equal the live
 * permalinks.
 */

const Heading = ({ title }: { title?: string | null }) => (title ? <h2 className="kb-w-title">{title}</h2> : null)

type PostLite = { id: number; title: string; slug: string; publishedAt?: string | null; categories?: unknown[] }

/** Published posts (the previewed drafts too while previewing), only the fields widgets need. */
async function allPosts(): Promise<PostLite[]> {
  const payload = await getPayloadClient()
  const draft = await isPreview()
  const { docs } = await payload.find({
    collection: 'posts',
    where: draft ? {} : { _status: { equals: 'published' } },
    draft,
    depth: 0,
    limit: 0,
    pagination: false,
    sort: '-publishedAt',
    overrideAccess: true,
    select: { title: true, slug: true, publishedAt: true, categories: true },
  })
  return docs as unknown as PostLite[]
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/**
 * Archives: posts grouped by month (or year), newest first. The site has no date archive pages,
 * so each group opens to its posts instead of linking to /2026/11/.
 */
export async function ArchivesWidget({ title, type, showCount, limit }: ArchivesProps) {
  const [posts, linker] = await Promise.all([allPosts(), getLinker()])
  const groups = new Map<string, { label: string; posts: PostLite[] }>()
  for (const p of posts) {
    if (!p.publishedAt) continue
    const d = new Date(p.publishedAt)
    const key = type === 'yearly' ? `${d.getUTCFullYear()}` : `${d.getUTCFullYear()}-${d.getUTCMonth()}`
    const label = type === 'yearly' ? `${d.getUTCFullYear()}` : `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    if (!groups.has(key)) groups.set(key, { label, posts: [] })
    groups.get(key)!.posts.push(p)
  }
  const list = [...groups.values()].slice(0, limit || 12)
  if (!list.length) return null
  return (
    <nav aria-label={title || 'Archives'} className="kb-w kb-w-archives">
      <Heading title={title} />
      <ul className="kb-w-list">
        {list.map((g) => (
          <li key={g.label}>
            <details>
              <summary>
                {g.label}
                {showCount ? <span className="kb-w-count"> ({g.posts.length})</span> : null}
              </summary>
              <ul className="kb-w-list kb-w-list--sub">
                {g.posts.map((p) => (
                  <li key={p.id}>
                    <Link href={docPath(linker, 'posts', p as never)}>{p.title}</Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Calendar: one month, Monday first; days with posts link to that day's (first) post. */
export async function CalendarWidget({ title, month }: CalendarProps) {
  const [posts, linker] = await Promise.all([allPosts(), getLinker()])
  const dated = posts.filter((p) => p.publishedAt)
  const ref = month === 'current' || !dated.length ? new Date() : new Date(dated[0].publishedAt as string)
  const y = ref.getUTCFullYear()
  const m = ref.getUTCMonth()
  const byDay = new Map<number, PostLite[]>()
  for (const p of dated) {
    const d = new Date(p.publishedAt as string)
    if (d.getUTCFullYear() === y && d.getUTCMonth() === m) byDay.set(d.getUTCDate(), [...(byDay.get(d.getUTCDate()) ?? []), p])
  }
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  return (
    <div className="kb-w kb-w-calendar">
      <Heading title={title} />
      <table>
        <caption>
          {MONTHS[m]} {y}
        </caption>
        <thead>
          <tr>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <th key={i} scope="col" title={['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}>
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((d, j) => {
                const ps = d ? byDay.get(d) : undefined
                return (
                  <td className={ps ? 'kb-w-calendar__has' : undefined} key={j}>
                    {d && ps ? (
                      <Link href={docPath(linker, 'posts', ps[0] as never)} title={ps.map((p) => p.title).join(' · ')}>
                        {d}
                      </Link>
                    ) : (
                      d
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type Taxonomy = 'categories' | 'tags' | 'industries' | 'services' | 'domains'
type Term = { id: number; name: string; slug: string; parent?: number | null; count: number; href?: string }

const RELATION_FIELD: Record<Taxonomy, string> = {
  categories: 'categories',
  tags: 'tags',
  industries: 'industries',
  services: 'services',
  domains: 'domains',
}

/** A taxonomy's terms with their published post counts and (categories, tags) archive links. */
async function termsOf(taxonomy: Taxonomy, linker: Linker): Promise<Term[]> {
  const payload = await getPayloadClient()
  const field = RELATION_FIELD[taxonomy]
  const [{ docs: terms }, { docs: posts }] = await Promise.all([
    payload.find({ collection: taxonomy, depth: 0, limit: 0, pagination: false, overrideAccess: true, sort: 'name' }),
    payload.find({
      collection: 'posts',
      where: { _status: { equals: 'published' } },
      depth: 0,
      limit: 0,
      pagination: false,
      overrideAccess: true,
      select: { [field]: true } as never,
    }),
  ])
  const counts = new Map<number, number>()
  for (const p of posts as Record<string, unknown>[]) {
    for (const r of (p[field] as unknown[] | undefined) ?? []) {
      const id = typeof r === 'object' && r ? (r as { id: number }).id : (r as number)
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }
  return (terms as { id: number; name: string; slug: string; parent?: unknown }[]).map((t) => ({
    id: t.id,
    name: t.name,
    slug: t.slug,
    parent: typeof t.parent === 'object' && t.parent ? (t.parent as { id: number }).id : ((t.parent as number | null | undefined) ?? null),
    count: counts.get(t.id) ?? 0,
    // Only categories and tags have archive pages on this site.
    href: taxonomy === 'categories' || taxonomy === 'tags' ? termPath(linker, taxonomy, t) : undefined,
  }))
}

function TermTree({ terms, parent, showCount, hierarchical }: { terms: Term[]; parent: number | null; showCount?: boolean | null; hierarchical?: boolean | null }) {
  const level = hierarchical ? terms.filter((t) => (t.parent ?? null) === parent) : terms
  if (!level.length) return null
  return (
    <ul className={parent ? 'kb-w-list kb-w-list--sub' : 'kb-w-list'}>
      {level.map((t) => (
        <li key={t.id}>
          {t.href ? <Link href={t.href}>{t.name}</Link> : <span>{t.name}</span>}
          {showCount ? <span className="kb-w-count"> ({t.count})</span> : null}
          {hierarchical ? <TermTree hierarchical showCount={showCount} parent={t.id} terms={terms} /> : null}
        </li>
      ))}
    </ul>
  )
}

/** Terms List / Categories List: a taxonomy's terms as links (or a dropdown). */
export async function TermsListWidget({ title, taxonomy, showCount, hierarchical, hideEmpty, dropdown }: TermsListProps) {
  const tax = (['categories', 'tags', 'industries', 'services', 'domains'].includes(taxonomy ?? '') ? taxonomy : 'categories') as Taxonomy
  const linker = await getLinker()
  let terms = await termsOf(tax, linker)
  if (hideEmpty !== false) terms = terms.filter((t) => t.count > 0)
  // Without hierarchy, or when a parent was hidden, every term is listed at the top level.
  const flat = !hierarchical || terms.some((t) => t.parent && !terms.find((p) => p.id === t.parent))
  if (!terms.length) return null
  return (
    <nav aria-label={title || tax} className="kb-w kb-w-terms">
      <Heading title={title} />
      {dropdown ? (
        <TermDropdown
          label={title || 'Select'}
          options={terms.filter((t) => t.href).map((t) => ({ label: `${t.name}${showCount ? ` (${t.count})` : ''}`, value: t.href as string }))}
        />
      ) : (
        <TermTree hierarchical={!flat} parent={null} showCount={showCount} terms={terms} />
      )}
    </nav>
  )
}

/** Tag Cloud: terms sized by how many published posts use them (8pt to 22pt, as WordPress). */
export async function TagCloudWidget({ title, taxonomy, limit, showCount }: TagCloudProps) {
  const tax: Taxonomy = taxonomy === 'categories' ? 'categories' : 'tags'
  const linker = await getLinker()
  const terms = (await termsOf(tax, linker))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit || 30)
    .sort((a, b) => a.name.localeCompare(b.name))
  if (!terms.length) return null
  const min = Math.min(...terms.map((t) => t.count))
  const max = Math.max(...terms.map((t) => t.count))
  const size = (n: number) => (max === min ? 13 : 8 + ((n - min) / (max - min)) * 14)
  return (
    <div className="kb-w kb-w-cloud">
      <Heading title={title} />
      <p className="kb-w-cloud__items">
        {terms.map((t) => (
          <Link href={t.href as string} key={t.id} style={{ fontSize: `${size(t.count).toFixed(1)}pt` }}>
            {t.name}
            {showCount ? <span className="kb-w-count"> ({t.count})</span> : null}
          </Link>
        ))}
      </p>
    </div>
  )
}

/** Latest Posts: the newest posts (optionally of some categories), as a list or a grid. */
export async function LatestPostsWidget({ title, count, categories, layout, columns, showImage, showDate, showExcerpt }: LatestPostsProps) {
  const ids = ((categories as unknown[] | null | undefined) ?? []).map((c) => (typeof c === 'object' && c ? (c as { id: number }).id : (c as number)))
  const where: Where | undefined = ids.length ? { categories: { in: ids } } : undefined
  const [{ docs }, linker] = await Promise.all([latest('posts', Math.min(24, Math.max(1, count || 5)), where), getLinker()])
  if (!docs.length) return null
  const grid = layout === 'grid'
  return (
    <div className="kb-w kb-w-latest">
      <Heading title={title} />
      <ul
        className={grid ? 'kb-w-latest__grid' : 'kb-w-latest__list'}
        style={grid ? ({ '--kb-cols': Math.min(4, Math.max(2, columns || 3)) } as React.CSSProperties) : undefined}
      >
        {docs.map((p) => {
          const img = showImage ? mediaURL(p.featuredImage as MediaType, 'medium') : null
          return (
            <li className="kb-w-latest__item" key={p.id}>
              {img ? (
                <Link className="kb-w-latest__img" href={docPath(linker, 'posts', p)} tabIndex={-1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" loading="lazy" src={img} />
                </Link>
              ) : null}
              <Link className="kb-w-latest__title" href={docPath(linker, 'posts', p)}>
                {p.title}
              </Link>
              {showDate && p.publishedAt ? <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time> : null}
              {showExcerpt && p.excerpt ? <p className="kb-w-latest__excerpt">{p.excerpt}</p> : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type PageLite = { id: number; title: string; path?: string | null; parent?: unknown; menu_order?: number | null }

/** Page List: the published pages (or a page's sub-pages) as a nested list. */
export async function PageListWidget({ title, parent, depth }: PageListProps) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'pages',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    sort: 'title',
    select: { title: true, path: true, parent: true, menu_order: true },
  })
  const pages = docs as unknown as PageLite[]
  const parentOf = (p: PageLite) => (typeof p.parent === 'object' && p.parent ? (p.parent as { id: number }).id : ((p.parent as number | null | undefined) ?? null))
  const rootId = parent ? (typeof parent === 'object' ? (parent as { id: number }).id : (parent as number)) : null
  const levels = Math.min(3, Math.max(1, depth || 2))
  const tree = (pid: number | null, level: number): React.ReactNode => {
    const kids = pages.filter((p) => parentOf(p) === pid).sort((a, b) => (a.menu_order ?? 0) - (b.menu_order ?? 0) || a.title.localeCompare(b.title))
    if (!kids.length || level > levels) return null
    return (
      <ul className={level > 1 ? 'kb-w-list kb-w-list--sub' : 'kb-w-list'}>
        {kids.map((p) => (
          <li key={p.id}>
            <Link href={p.path || '/'}>{p.title}</Link>
            {tree(p.id, level + 1)}
          </li>
        ))}
      </ul>
    )
  }
  const list = tree(rootId, 1)
  if (!list) return null
  return (
    <nav aria-label={title || 'Pages'} className="kb-w kb-w-pages">
      <Heading title={title} />
      {list}
    </nav>
  )
}

/** RSS: the newest items of a feed (read on the server, cached 30 minutes). */
export async function RssWidget({ title, url, count, showDate, showExcerpt, newTab }: RssProps) {
  const items = url ? await readFeed(url) : []
  if (!items.length) return null
  const ext = newTab === false ? {} : { rel: 'noopener noreferrer', target: '_blank' }
  return (
    <div className="kb-w kb-w-rss">
      <Heading title={title} />
      <ul className="kb-w-rss__list">
        {items.slice(0, Math.min(20, Math.max(1, count || 5))).map((it, i) => (
          <li key={it.link + i}>
            <a href={it.link} {...ext}>
              {it.title}
            </a>
            {showDate && it.date ? <time dateTime={it.date.toISOString()}>{formatDate(it.date.toISOString())}</time> : null}
            {showExcerpt && it.summary ? <p>{it.summary}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Custom HTML: the code as written. Without "Allow scripts", script tags, on…="…" handlers and
 * javascript: links are removed first (editors are trusted, as with WordPress's Custom HTML).
 */
export function CustomHtmlWidget({ html, allowScripts }: CustomHtmlProps) {
  if (!html?.trim()) return null
  if (allowScripts) return <HtmlWithScripts html={html} />
  const clean = html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|action|formaction)\s*=\s*(["']?)\s*javascript:[^"'\s>]*\2/gi, '$1="#"')
  return <div className="kb-w-html" dangerouslySetInnerHTML={{ __html: clean }} />
}

/**
 * Shortcode: [webinar_speakers] is placed by the webinar page itself; the FAQ shortcodes add
 * nothing (the FAQ box already shows); others are WordPress plugin shortcodes: nothing.
 */
export function ShortcodeWidget(_props: { code?: string | null }) {
  return null
}

/** Social Icons with no links of their own: the footer's social links. */
export async function SocialIconsWidget(props: SocialIconsProps) {
  if (props.links?.some((l) => l?.url)) return <SocialIconsBlock {...props} />
  const { footer } = await getSiteTemplates()
  const links = ((footer?.footer as { socialLinks?: { platform: string; url: string }[] } | undefined)?.socialLinks ?? []).map((s) => ({ ...s }))
  return links.length ? <SocialIconsBlock {...props} links={links} /> : null
}

/** Website renderers by block slug (RichText.tsx); other blocks use their registry Component. */
export const WIDGET_RENDERERS: Record<string, (props: Record<string, unknown>) => React.ReactNode | Promise<React.ReactNode>> = {
  archives: (p) => <ArchivesWidget {...(p as ArchivesProps)} />,
  calendar: (p) => <CalendarWidget {...(p as CalendarProps)} />,
  termsList: (p) => <TermsListWidget {...(p as TermsListProps)} />,
  categoriesList: (p) => <TermsListWidget {...(p as TermsListProps)} taxonomy="categories" />,
  tagCloud: (p) => <TagCloudWidget {...(p as TagCloudProps)} />,
  latestPosts: (p) => <LatestPostsWidget {...(p as LatestPostsProps)} />,
  pageList: (p) => <PageListWidget {...(p as PageListProps)} />,
  rss: (p) => <RssWidget {...(p as RssProps)} />,
  customHtml: (p) => <CustomHtmlWidget {...(p as CustomHtmlProps)} />,
  shortcode: (p) => <ShortcodeWidget code={p.code as string} />,
  socialIcons: (p) => <SocialIconsWidget {...(p as SocialIconsProps)} />,
}
