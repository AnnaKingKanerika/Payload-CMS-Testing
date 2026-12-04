import Link from 'next/link'
import React from 'react'

import type { PillarPage, Post } from '@/payload-types'
import { getLinker, getListingCrumb, latest } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'

import { mediaURL } from '../../Media'
import { headingsOf, RichText } from '../../RichText'
import { Crumbs } from './Crumbs'
import { KhToggle } from './KhToggle'
import '../single/blog-post.css'
import './resource.css'

type LNode = { type?: string; tag?: string; text?: string; fields?: { url?: string }; children?: LNode[] }

const textOf = (n: LNode): string => (typeof n.text === 'string' ? n.text : (n.children ?? []).map(textOf).join(''))
const firstUrl = (n: LNode): string | undefined =>
  n.fields?.url ?? (n.children ?? []).map(firstUrl).find((u): u is string => Boolean(u))

/**
 * The page's topics: each H3 that links to a blog post (kanerika.com reads `.pillar-page-blogs h3`).
 * The post is found by the last part of the link, its slug.
 */
export function pillarTopics(content: PillarPage['content']): { label: string; slug: string }[] {
  const out: { label: string; slug: string }[] = []
  const walk = (nodes: LNode[]) => {
    for (const n of nodes) {
      if (n.type === 'heading' && n.tag === 'h3') {
        // Payload stores link URLs encoded (encodeURIComponent).
        const raw = firstUrl(n)
        let url = raw
        try {
          url = raw ? decodeURIComponent(raw) : raw
        } catch {}
        const slug = url?.split('?')[0].split('#')[0].split('/').filter(Boolean).pop()
        const label = textOf(n).replace(/ /g, ' ').trim()
        if (slug && label && !out.some((t) => t.slug === slug)) out.push({ label, slug })
      } else if (n.children) walk(n.children)
    }
  }
  walk(((content?.root as LNode | undefined)?.children ?? []) as LNode[])
  return out
}

const Chevron = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} height="12" viewBox="0 0 7 12" width="7">
    <path d="M1 11L6 6L1 1" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.2" />
  </svg>
)

function PillarCard({ page, href, active }: { page: PillarPage; href: string; active: boolean }) {
  const icon = mediaURL(page.featuredImage)
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {icon ? <img alt="" className="khp-card__icon" height={48} src={icon} width={48} /> : <span className="khp-card__icon" />}
      <span className="khp-card__title">{page.title}</span>
    </>
  )
  return active ? (
    <div aria-current="page" className="khp-card khp-card--active">
      {inner}
    </div>
  ) : (
    <Link className="khp-card" href={href}>
      {inner}
    </Link>
  )
}

/**
 * Knowledge Hub pillar page (Elementor single template "Knowledge Hub" 56071): breadcrumbs, the
 * heading and one card per pillar page, then the page's topics (its linked H3s) on the left and the
 * chosen topic's blog post on the right. kanerika.com loads the post with JavaScript from its REST
 * API; here the server renders it, chosen with ?topic=<post slug> (the first topic by default).
 */
export async function KnowledgeHubPage({ doc, topic }: { doc: PillarPage; topic?: string }) {
  const linker = await getLinker()
  const listing = await getListingCrumb('pillar-pages')
  // Oldest first, as on kanerika.com (Elementor Posts widget, order ascending).
  const pages = [...(await latest('pillar-pages', 20)).docs].reverse()
  const topics = pillarTopics(doc.content)
  const active = topics.find((t) => t.slug === topic) ?? topics[0]
  const post: Post | undefined = active ? (await latest('posts', 1, { slug: { equals: active.slug } })).docs[0] : undefined
  const sections = post ? headingsOf(post.content) : []
  const self = docPath(linker, 'pillar-pages', doc as never)
  const activePage = pages.find((p) => p.id === doc.id) ?? doc

  return (
    <article className="rs rs--kh">
      <div className="rs-crumbs-row rs-crumbs-row--kh">
        <div className="rs-wrap">
          <div className="khp-pad">
            <Crumbs items={[...(listing ? [listing] : []), { label: doc.title }]} />
          </div>
        </div>
      </div>

      <div className="rs-wrap khp-intro">
        <div className="khp-intro__text">
          <p className="khp-intro__kicker">Kanerika Knowledge Hub</p>
          <p className="khp-intro__title">Explore Tech Insights, Trends, and Innovations</p>
        </div>
        <nav aria-label="Knowledge Hub" className="khp-menu khp-menu--grid">
          {pages.map((p) => (
            <PillarCard active={p.id === doc.id} href={docPath(linker, 'pillar-pages', p as never)} key={p.id} page={p} />
          ))}
        </nav>
        <KhToggle className="khp-drop" label={<PillarCard active href={self} page={activePage} />}>
          {pages
            .filter((p) => p.id !== doc.id)
            .map((p) => (
              <PillarCard active={false} href={docPath(linker, 'pillar-pages', p as never)} key={p.id} page={p} />
            ))}
        </KhToggle>
      </div>

      <div className="rs-wrap khp-body">
        <aside className="khp-side">
          <h1 className="khp-side__title">{doc.title}</h1>
          <KhToggle className="khp-sub" label={<span className="khp-sub__label">Subcategory</span>}>
            <ul className="khp-toc">
              {topics.map((t) => {
                const on = t.slug === active?.slug
                return (
                  <li className={on ? 'khp-toc__item is-active' : 'khp-toc__item'} key={t.slug}>
                    <Link aria-current={on ? 'true' : undefined} href={`${self}?topic=${encodeURIComponent(t.slug)}#khp-article`} scroll={!on}>
                      <Chevron className="khp-toc__chevron" />
                      {t.label}
                    </Link>
                    {on && sections.length ? (
                      <ul className="khp-toc__sub">
                        {sections.map((s) => (
                          <li key={s.id}>
                            <a href={`#${s.id}`}>{s.text}</a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </KhToggle>
        </aside>

        <div className="khp-main" id="khp-article">
          {post ? (
            <div className="bp-content khp-article">
              <h2 className="khp-article__title">{post.title}</h2>
              <RichText data={post.content} />
            </div>
          ) : active ? (
            <p className="khp-article__missing">This article is not on the website yet.</p>
          ) : null}
        </div>
      </div>
    </article>
  )
}
