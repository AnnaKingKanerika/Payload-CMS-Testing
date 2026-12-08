import React from 'react'

import { SOCIAL_ICONS, SOCIAL_NAMES } from '@/components/site/socialIcons'

import { safeColor } from '../fields'

/* Widgets drawn the same in the editor and on the website (no server data). */

export type SearchProps = {
  label?: string | null
  showLabel?: boolean | null
  placeholder?: string | null
  buttonText?: string | null
  buttonPosition?: string | null
}

/** Search: a form to the site's search page (/search?q=…), as WordPress's Search block. */
export function SearchBlock({ label, showLabel, placeholder, buttonText, buttonPosition }: SearchProps) {
  const text = label || 'Search'
  const inside = buttonPosition !== 'outside'
  return (
    <form action="/search" className={`kb-w-search${inside ? ' kb-w-search--inside' : ''}`} method="get" role="search">
      <label className={showLabel === false ? 'kb-w-search__label kb-sr' : 'kb-w-search__label'}>
        <span>{text}</span>
        <span className="kb-w-search__row">
          <input className="kb-w-search__input" maxLength={100} name="q" placeholder={placeholder || 'Search…'} type="search" />
          {buttonPosition === 'none' ? null : (
            <button className="kb-w-search__btn" type="submit">
              {buttonText || 'Search'}
            </button>
          )}
        </span>
      </label>
    </form>
  )
}

export const SOCIAL_PLATFORMS = Object.entries(SOCIAL_NAMES).map(([value, label]) => ({ label, value }))

export type SocialIconsProps = {
  links?: { platform?: string | null; url?: string | null; id?: string | null }[] | null
  size?: string | null
  style?: string | null
  align?: string | null
  iconColor?: string | null
  backgroundColor?: string | null
  newTab?: boolean | null
}

/** Social Icons: brand icons linking to profiles (the footer's icon set). */
export function SocialIconsBlock({ links, size, style, align, iconColor, backgroundColor, newTab }: SocialIconsProps) {
  const items = (links ?? []).filter((l) => l?.url && l.platform && SOCIAL_ICONS[l.platform])
  if (!items.length) return <p className="kb-widget-empty">Add social links with “Edit”.</p>
  const px = size === 'small' ? 16 : size === 'large' ? 28 : 22
  const css = {
    ...(safeColor(iconColor) ? { '--kb-si-fg': iconColor } : {}),
    ...(safeColor(backgroundColor) ? { '--kb-si-bg': backgroundColor } : {}),
    '--kb-si-size': `${px}px`,
  } as React.CSSProperties
  return (
    <ul className={`kb-w-social kb-w-social--${style || 'filled'} kb-w-social--${align || 'left'}`} style={css}>
      {items.map((l, i) => (
        <li key={l.id ?? i}>
          <a
            aria-label={SOCIAL_NAMES[l.platform as string]}
            href={l.url as string}
            rel={newTab === false ? undefined : 'noopener noreferrer'}
            target={newTab === false ? undefined : '_blank'}
          >
            <svg aria-hidden="true" fill="currentColor" height={px} viewBox="0 0 24 24" width={px}>
              {SOCIAL_ICONS[l.platform as string]}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  )
}

export type CustomHtmlProps = { html?: string | null; allowScripts?: boolean | null }

/** Custom HTML, editor view: the code itself (the website renders it, src/components/site/widgets). */
export function CustomHtmlPreview({ html, allowScripts }: CustomHtmlProps) {
  if (!html?.trim()) return <p className="kb-widget-empty">Paste HTML / CSS with “Edit”.</p>
  return (
    <div className="kb-w-code">
      <p className="kb-w-code__label">
        Custom HTML{allowScripts ? ' · scripts allowed' : /<script/i.test(html) ? ' · scripts are removed on the website' : ''}
      </p>
      <pre className="kb-w-code__pre">
        <code>{html.length > 1500 ? `${html.slice(0, 1500)}\n…` : html}</code>
      </pre>
    </div>
  )
}

/** Shortcodes the website understands (see src/components/site/widgets). */
export const KNOWN_SHORTCODES: Record<string, string> = {
  '[webinar_speakers]': 'Webinars only: shows the webinar’s speakers here instead of at the end of the page.',
  '[blog_faq]': 'The post’s FAQ box is already shown below the post; this shortcode adds nothing.',
  '[faq_accordion]': 'The page’s FAQ is already shown; this shortcode adds nothing.',
}

export const normalizeShortcode = (code?: string | null) => (code ?? '').trim().replace(/\s+/g, ' ')

/** Shortcode, editor view: the code and what it does on this site. */
export function ShortcodePreview({ code }: { code?: string | null }) {
  const c = normalizeShortcode(code)
  if (!c) return <p className="kb-widget-empty">Type a shortcode with “Edit”, e.g. [webinar_speakers].</p>
  const known =
    KNOWN_SHORTCODES[c.toLowerCase()] ??
    (/^\[youtube-feed\s+(id|feed)\s*=\s*["']?\d+["']?\s*\]$/i.test(c) ? 'A YouTube feed (Tools → YouTube Playlists) shows here.' : undefined)
  return (
    <div className={`kb-w-shortcode${known ? '' : ' kb-w-shortcode--unknown'}`}>
      <code>{c}</code>
      <p>{known ?? 'This shortcode is not known on this website: nothing is shown for it. (WordPress plugin shortcodes do not work here.)'}</p>
    </div>
  )
}
