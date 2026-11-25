'use client'

import { Link, useAuth, useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

import { AccountMenu } from '../AccountMenu'
import { installReplaceTracker } from '../MediaLibrary/replaceTarget'
import './index.scss'

const baseClass = 'kc-adminbar'

/** What the search looks in, and which fields it matches. Results respect each user's access. */
const SEARCH_SOURCES: { slug: string; fields: string[]; title: (doc: Record<string, unknown>) => string }[] = [
  { slug: 'posts', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'pages', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'case-studies', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'webinars', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'checklists', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'data-sheets', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'pillar-pages', fields: ['title', 'slug'], title: (d) => String(d.title ?? '') },
  { slug: 'categories', fields: ['name', 'slug'], title: (d) => String(d.name ?? '') },
  { slug: 'tags', fields: ['name', 'slug'], title: (d) => String(d.name ?? '') },
  { slug: 'media', fields: ['filename', 'alt'], title: (d) => String(d.alt || d.filename || '') },
  { slug: 'users', fields: ['name', 'email'], title: (d) => String(d.name || d.email || '') },
]

const SETTINGS_LINKS: { label: string; global?: string; collection?: string }[] = [
  { label: 'General', global: 'general-settings' },
  { label: 'Permalinks', global: 'permalinks' },
  { label: 'Redirects', collection: 'redirects' },
]

const PER_SOURCE = 5

type Result = { id: string; label: string; type: string; status?: string; href: string }

/**
 * WordPress-style admin bar above the whole admin: View Frontend, a search across all
 * content (Ctrl+K / ⌘K), and Settings.
 */
export function AdminBar() {
  // Media picker: opened by an image's "Replace", it shows the image being replaced.
  useEffect(() => installReplaceTracker(), [])
  const { config } = useConfig()
  const { permissions, user } = useAuth()
  const router = useRouter()
  const adminRoute = config.routes.admin
  const apiRoute = config.routes.api
  const serverURL = config.serverURL || ''

  const labelOf = useCallback(
    (slug: string) => {
      const label = config.collections.find((c) => c.slug === slug)?.labels?.singular
      return typeof label === 'string' ? label : slug
    },
    [config.collections],
  )

  const sources = useMemo(
    () =>
      SEARCH_SOURCES.filter(
        (s) =>
          config.collections.some((c) => c.slug === s.slug) &&
          Boolean(permissions?.collections?.[s.slug]?.read),
      ),
    [config.collections, permissions],
  )

  const settings = useMemo(
    () =>
      SETTINGS_LINKS.filter((l) =>
        l.global
          ? config.globals.some((g) => g.slug === l.global) && permissions?.globals?.[l.global]?.read
          : config.collections.some((c) => c.slug === l.collection) &&
            permissions?.collections?.[l.collection!]?.read,
      ).map((l) => ({
        label: l.label,
        href: formatAdminURL({ adminRoute, path: l.global ? `/globals/${l.global}` : `/collections/${l.collection}` }),
      })),
    [adminRoute, config.collections, config.globals, permissions],
  )

  // --- Search ---
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    const timer = setTimeout(async () => {
      const lists = await Promise.all(
        sources.map(async (source) => {
          const params = new URLSearchParams({ limit: String(PER_SOURCE), depth: '0', draft: 'true', sort: '-updatedAt' })
          source.fields.forEach((field, i) => params.set(`where[or][${i}][${field}][like]`, q))
          try {
            const res = await fetch(`${serverURL}${apiRoute}/${source.slug}?${params}`, {
              credentials: 'include',
              signal: controller.signal,
            })
            if (!res.ok) return []
            const data = (await res.json()) as { docs?: Record<string, unknown>[] }
            return (data.docs ?? []).map(
              (doc): Result => ({
                id: `${source.slug}-${String(doc.id)}`,
                label: source.title(doc) || `#${String(doc.id)}`,
                type: labelOf(source.slug),
                status: typeof doc._status === 'string' ? doc._status : undefined,
                href: formatAdminURL({ adminRoute, path: `/collections/${source.slug}/${String(doc.id)}` }),
              }),
            )
          } catch {
            return []
          }
        }),
      )
      if (controller.signal.aborted) return
      setResults(lists.flat())
      setActive(0)
      setLoading(false)
    }, 250)
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [query, sources, serverURL, apiRoute, adminRoute, labelOf])

  // Ctrl+K / ⌘K focuses the search, as in WordPress.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Close the results when clicking elsewhere.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const go = (result: Result | undefined) => {
    if (!result) return
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
    router.push(result.href)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(results[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    }
  }

  if (!user) return null

  const showResults = open && query.trim().length >= 2

  return (
    <div className={baseClass} role="navigation" aria-label="Toolbar">
      <a className={`${baseClass}__item`} href="/" target="_blank" rel="noopener noreferrer">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 2 1.5 9.5h2.5V18h4.5v-5h3v5H16V9.5h2.5z" />
        </svg>
        <span>View Frontend</span>
      </a>

      <div className={`${baseClass}__search`} ref={wrapRef}>
        <svg aria-hidden="true" className={`${baseClass}__search-icon`} width="14" height="14" viewBox="0 0 20 20">
          <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m13 13 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          aria-activedescendant={showResults && results[active] ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={showResults}
          aria-label="Search posts, pages, media and more"
          className={`${baseClass}__search-input`}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search"
          ref={inputRef}
          role="combobox"
          type="search"
          value={query}
        />
        <kbd className={`${baseClass}__kbd`}>{isMac ? '⌘K' : 'Ctrl+K'}</kbd>

        {showResults ? (
          <ul className={`${baseClass}__results`} id={listId} role="listbox">
            {loading && !results.length ? <li className={`${baseClass}__empty`}>Searching…</li> : null}
            {!loading && !results.length ? <li className={`${baseClass}__empty`}>No results for “{query.trim()}”</li> : null}
            {results.map((r, i) => (
              <li
                aria-selected={i === active}
                className={`${baseClass}__result${i === active ? ` ${baseClass}__result--active` : ''}`}
                id={`${listId}-${i}`}
                key={r.id}
                onMouseDown={(e) => {
                  e.preventDefault()
                  go(r)
                }}
                onMouseEnter={() => setActive(i)}
                role="option"
              >
                <span className={`${baseClass}__result-label`}>{r.label}</span>
                <span className={`${baseClass}__result-meta`}>
                  {r.type}
                  {r.status === 'draft' ? ' · Draft' : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {settings.length ? (
        <div className={`${baseClass}__menu`}>
          <button aria-haspopup="true" className={`${baseClass}__item`} type="button">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
              <path d="M17.4 11.2a7.6 7.6 0 0 0 0-2.4l1.9-1.5-1.8-3.1-2.3.9a7 7 0 0 0-2-1.2L12.8 1.5H9.2l-.4 2.4a7 7 0 0 0-2 1.2l-2.3-.9-1.8 3.1 1.9 1.5a7.6 7.6 0 0 0 0 2.4l-1.9 1.5 1.8 3.1 2.3-.9a7 7 0 0 0 2 1.2l.4 2.4h3.6l.4-2.4a7 7 0 0 0 2-1.2l2.3.9 1.8-3.1zM11 13.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z" />
            </svg>
            <span>Settings</span>
          </button>
          <ul className={`${baseClass}__dropdown`}>
            {settings.map((s) => (
              <li key={s.href}>
                <Link href={s.href} prefetch={false}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Right side, as in WordPress: "Howdy, Name" with the profile menu (Edit Profile, Color Scheme, Log out). */}
      <div className={`${baseClass}__account`}>
        <AccountMenu />
      </div>
    </div>
  )
}
