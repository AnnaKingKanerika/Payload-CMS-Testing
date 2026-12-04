'use client'

import { usePathname } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

import './site-admin-bar.css'

/**
 * WordPress's admin bar on the website, for logged-in CMS users only:
 *   Kanerika (Dashboard, Posts, Pages, Media, Reuse Templates) · + New · Edit Post/Page/Category …
 *   … Howdy, Name (Edit Profile, Log Out) · Search
 * Visitors never see it: it asks /next/admin-bar who is logged in and renders nothing for them,
 * so the pages themselves stay the same for everyone.
 */

type Link = { label: string; href: string }

/** Admin links open in a new tab, so the page being viewed stays open. */
const NEW_TAB = { rel: 'noopener', target: '_blank' } as const
type BarData = {
  user: { name: string; email: string; avatar: string | null } | null
  admin?: string
  profile?: string
  newItems?: Link[]
  edit?: Link[]
}

const Icon = {
  plus: (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
      <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
  pencil: (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
      <path d="m13.9 2.6 3.5 3.5-9.8 9.8-4.3.8.8-4.3zM3.3 16.7h13.4v1.6H3.3z" />
    </svg>
  ),
  search: (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20">
      <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="m13 13 5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
}

export function SiteAdminBar() {
  const pathname = usePathname()
  const [data, setData] = useState<BarData | null>(null)
  const [searching, setSearching] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let live = true
    fetch(`/next/admin-bar?path=${encodeURIComponent(pathname || '/')}`, { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d: BarData) => live && setData(d))
      .catch(() => live && setData({ user: null }))
    return () => {
      live = false
    }
  }, [pathname])

  // Push the site down by the bar's height, as WordPress does.
  const shown = Boolean(data?.user)
  useEffect(() => {
    document.documentElement.classList.toggle('has-wpbar', shown)
    return () => document.documentElement.classList.remove('has-wpbar')
  }, [shown])

  useEffect(() => {
    if (searching) searchRef.current?.focus()
  }, [searching])

  if (!data?.user) return null
  const admin = data.admin ?? '/admin'

  const logOut = async () => {
    await fetch('/api/users/logout', { method: 'POST', credentials: 'include' }).catch(() => undefined)
    window.location.reload()
  }

  return (
    <div className="wpbar" role="navigation" aria-label="Toolbar">
      <ul className="wpbar__group">
        <li className="wpbar__menu">
          <a {...NEW_TAB} className="wpbar__item wpbar__item--site" href={admin}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" height={18} src="/brand/favicon-32.png" width={18} />
            <span>Kanerika</span>
          </a>
          <ul className="wpbar__dropdown">
            <li>
              <a {...NEW_TAB} href={admin}>Dashboard</a>
            </li>
            <li>
              <a {...NEW_TAB} href={`${admin}/collections/posts`}>Posts</a>
            </li>
            <li>
              <a {...NEW_TAB} href={`${admin}/collections/pages`}>Pages</a>
            </li>
            <li>
              <a {...NEW_TAB} href={`${admin}/collections/media`}>Media</a>
            </li>
            <li>
              <a {...NEW_TAB} href={`${admin}/collections/reuse-templates`}>Reuse Templates</a>
            </li>
          </ul>
        </li>

        {data.newItems?.length ? (
          <li className="wpbar__menu">
            <a {...NEW_TAB} className="wpbar__item" href={data.newItems[0].href}>
              {Icon.plus}
              <span>New</span>
            </a>
            <ul className="wpbar__dropdown">
              {data.newItems.map((n) => (
                <li key={n.href}>
                  <a {...NEW_TAB} href={n.href}>{n.label}</a>
                </li>
              ))}
            </ul>
          </li>
        ) : null}

        {data.edit?.map((e) => (
          <li key={e.href}>
            <a {...NEW_TAB} aria-label={e.label} className="wpbar__item" href={e.href} title={e.label}>
              {Icon.pencil}
              <span>{e.label}</span>
            </a>
          </li>
        ))}
      </ul>

      <ul className="wpbar__group wpbar__group--right">
        <li className="wpbar__menu wpbar__menu--right">
          <a {...NEW_TAB} className="wpbar__item" href={data.profile ?? `${admin}/account`}>
            <span className="wpbar__howdy">Howdy, {data.user.name}</span>
            {data.user.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" className="wpbar__avatar" height={18} src={data.user.avatar} width={18} />
            ) : (
              <span aria-hidden="true" className="wpbar__avatar wpbar__avatar--blank">
                {data.user.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </a>
          <ul className="wpbar__dropdown wpbar__dropdown--account">
            <li className="wpbar__who">
              <strong>{data.user.name}</strong>
              <span>{data.user.email}</span>
            </li>
            <li>
              <a {...NEW_TAB} href={data.profile ?? `${admin}/account`}>Edit Profile</a>
            </li>
            <li>
              <button onClick={logOut} type="button">
                Log Out
              </button>
            </li>
          </ul>
        </li>
        <li className="wpbar__search">
          {searching ? (
            <form action="/search" method="get">
              <input
                aria-label="Search the website"
                className="wpbar__search-input"
                name="q"
                onBlur={(e) => !e.currentTarget.value && setSearching(false)}
                placeholder="Search"
                ref={searchRef}
                type="search"
              />
            </form>
          ) : (
            <button aria-label="Search" className="wpbar__item" onClick={() => setSearching(true)} type="button">
              {Icon.search}
            </button>
          )}
        </li>
      </ul>
    </div>
  )
}
