import React from 'react'

import { getSiteTemplates } from '@/lib/site/data'

import './footer.css'
import { mediaURL } from './Media'
import { SmartLink } from './SmartLink'
import { SocialIcons } from './socialIcons'

type LinkItem = { label?: string | null; url?: string | null; id?: string | null }
type Column = { title: string; inline?: boolean | null; links?: LinkItem[] | null; id?: string | null }
type Badge = { label: string; url?: string | null; side?: 'left' | 'right' | null; image?: unknown; id?: string | null }
export type FooterData = {
  logo?: unknown
  about?: string | null
  newsletter?: { heading?: string | null; placeholder?: string | null; buttonLabel?: string | null; formAction?: string | null } | null
  socialLinks?: { platform: string; url: string; id?: string | null }[] | null
  columns?: Column[] | null
  badges?: Badge[] | null
  copyright?: string | null
  legalLinks?: LinkItem[] | null
}

function LinkList({ links, className }: { links?: LinkItem[] | null; className: string }) {
  return (
    <ul className={className}>
      {(links ?? []).map((l, i) =>
        l.label && l.url ? (
          <li key={l.id ?? i}>
            <SmartLink href={l.url}>{l.label}</SmartLink>
          </li>
        ) : null,
      )}
    </ul>
  )
}

function Badges({ badges, side }: { badges: Badge[]; side: 'left' | 'right' }) {
  const list = badges.filter((b) => (b.side ?? 'left') === side && mediaURL(b.image as never))
  if (!list.length) return null
  return (
    <ul className={`kf-badges kf-badges--${side}`}>
      {list.map((b, i) => {
        const img = (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={b.label}
            // Reserve the badge's space before it loads (CSS keeps it 58px tall, width auto).
            height={(b.image as { height?: number | null } | null)?.height ?? undefined}
            loading="lazy"
            src={mediaURL(b.image as never)!}
            width={(b.image as { width?: number | null } | null)?.width ?? undefined}
          />
        )
        return (
          <li key={b.id ?? i}>
            {b.url ? (
              <a aria-label={b.label} href={b.url} rel="noopener noreferrer" target="_blank">
                {img}
              </a>
            ) : (
              img
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Site footer from the Reuse Template marked "Use on all pages" (Reuse Templates > Footer).
 * Same layout as the Elementor "Global Footer 2": logo and about text with the newsletter and
 * social icons beside them, a 7-column link grid, a Company row, two badge groups split by a
 * divider, then copyright and legal links.
 */
export async function Footer() {
  const { footer } = await getSiteTemplates()
  const data = (footer?.footer ?? {}) as FooterData
  const logo = mediaURL(data.logo as never) ?? '/brand/kanerika-logo-white.svg'
  const copyright = (data.copyright || '© {year} Copyright. All rights reserved').replace('{year}', String(new Date().getFullYear()))
  const columns = (data.columns ?? []).filter((c) => c.title)
  const gridColumns = columns.filter((c) => !c.inline)
  const rows = columns.filter((c) => c.inline)
  const badges = data.badges ?? []
  const news = data.newsletter

  return (
    <footer className="kf" id="main-footer">
      <div className="container kf__inner">
        <div className="kf__head">
          <div className="kf__brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="Kanerika logo" className="kf__logo" height={52} src={logo} width={190} />
            {data.about ? <p className="kf__about">{data.about}</p> : null}
          </div>

          <div className="kf__news">
            {news?.heading ? <p className="kf__news-text">{news.heading}</p> : null}
            {news?.formAction ? (
              <form action={news.formAction} className="kf__form" method="post">
                <input aria-label="Email address" name="email" placeholder={news.placeholder || 'Enter your email address'} required type="email" />
                <button type="submit">{news.buttonLabel || 'Subscribe'}</button>
              </form>
            ) : null}
            <SocialIcons className="kf__social" links={(data.socialLinks ?? []).map((s) => ({ platform: s.platform, url: s.url }))} />
          </div>
        </div>

        {gridColumns.length ? (
          <div className="kf__grid">
            {gridColumns.map((c, i) => (
              <div className="kf__col" key={c.id ?? i}>
                <p className="kf__title">{c.title}</p>
                <LinkList className="kf__links" links={c.links} />
              </div>
            ))}
          </div>
        ) : null}

        {rows.map((c, i) => (
          <div className="kf__row" key={c.id ?? i}>
            <p className="kf__title">{c.title}</p>
            <LinkList className="kf__inline" links={c.links} />
          </div>
        ))}

        <div className="kf__bottom">
          {badges.length ? (
            <div className="kf__accreditations">
              <Badges badges={badges} side="left" />
              {badges.some((b) => b.side === 'right') ? <span aria-hidden="true" className="kf__divider" /> : null}
              <Badges badges={badges} side="right" />
            </div>
          ) : null}

          <div className="kf__legal">
            <p className="kf__copyright">{copyright}</p>
            <LinkList className="kf__inline kf__inline--legal" links={data.legalLinks} />
          </div>
        </div>
      </div>
    </footer>
  )
}
