'use client'

import { Link, useAuth, useConfig, usePreferences } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  applyColorScheme,
  COLOR_SCHEME_PREF_KEY,
  COLOR_SCHEMES,
  DEFAULT_COLOR_SCHEME,
  getColorScheme,
} from '../../../lib/admin/colorSchemes'
import './index.scss'

const baseClass = 'kc-account'

type MenuUser = {
  id?: number | string
  email?: string
  name?: string | null
  role?: string | null
  author_profile_picture?: unknown
}

const ROLE_LABELS: Record<string, string> = {
  administrator: 'Administrator',
  editor: 'Editor',
  author: 'Author',
  'seo-team': 'SEO Team',
}

const initialsOf = (user: MenuUser): string => {
  const source = user.name?.trim() || user.email?.split('@')[0] || '?'
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2)
  return letters.toUpperCase()
}

const pictureOf = (user: MenuUser): string | null => {
  const pic = user.author_profile_picture as
    | { url?: string | null; sizes?: Record<string, { url?: string | null }> }
    | null
    | undefined
  if (!pic || typeof pic !== 'object') return null
  return pic.sizes?.thumbnail?.url || pic.url || null
}

function Avatar({ user, size }: { user: MenuUser; size: 'sm' | 'lg' }) {
  const src = pictureOf(user)
  return (
    <span aria-hidden="true" className={`${baseClass}__avatar ${baseClass}__avatar--${size}`}>
      {src ? <img alt="" src={src} /> : initialsOf(user)}
    </span>
  )
}

/**
 * Replaces the header avatar. Payload wraps the avatar in a link to the Account page,
 * so the click is caught on that link (capture phase) and opens this menu instead.
 */
export function AccountMenu() {
  const { user } = useAuth()
  const {
    config: {
      admin: { routes: adminRoutes },
      routes: { admin: adminRoute },
    },
  } = useConfig()
  const pathname = usePathname()
  const { getPreference, setPreference } = usePreferences()
  const [scheme, setScheme] = useState<string>(DEFAULT_COLOR_SCHEME)
  const [schemesOpen, setSchemesOpen] = useState(false)

  // The saved colour scheme (the page already shows it; this only marks it in the list).
  useEffect(() => {
    let cancelled = false
    void getPreference<string>(COLOR_SCHEME_PREF_KEY).then((value) => {
      if (!cancelled && value) setScheme(getColorScheme(value).id)
    })
    return () => {
      cancelled = true
    }
  }, [getPreference])

  const chooseScheme = (id: string) => {
    setScheme(id)
    applyColorScheme(id)
    void setPreference(COLOR_SCHEME_PREF_KEY, id)
  }

  const menuRef = useRef<HTMLDivElement>(null)
  /** The "Howdy, Name" button in the admin bar that opens the menu. */
  const anchorRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  // The swatch grid starts folded each time the menu opens.
  useEffect(() => {
    if (!open) setSchemesOpen(false)
  }, [open])
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null)
  const menuId = useId()

  const place = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    setPosition({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) })
  }, [])

  const close = useCallback((returnFocus = false) => {
    setOpen(false)
    if (returnFocus) anchorRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    place()

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (menuRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place, close])

  // Close after navigating.
  useEffect(() => {
    setOpen(false)
  }, [pathname])

  if (!user) return null
  const menuUser = user as MenuUser
  const displayName = menuUser.name?.trim() || menuUser.email || 'Account'
  const roleLabel = menuUser.role ? (ROLE_LABELS[menuUser.role] ?? menuUser.role) : null

  // Same target as "Users > Edit Profile" in the sidebar: the user's own document.
  const profileHref = formatAdminURL({
    adminRoute,
    path: `/collections/${(user as { collection?: string }).collection ?? 'users'}/${menuUser.id}`,
  })
  const logoutHref = formatAdminURL({ adminRoute, path: adminRoutes.logout })

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? [])
    const index = items.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'ArrowDown' ? index + 1 : index - 1
    items[(next + items.length) % items.length]?.focus()
  }

  const menu =
    open && position
      ? createPortal(
          // Rendered in <body> so the admin bar's overflow never clips it.
          <div
            aria-label="Account menu"
            className={`${baseClass}__menu`}
            id={menuId}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onMenuKeyDown}
            ref={menuRef}
            role="menu"
            style={{ top: position.top, right: position.right }}
          >
            <div className={`${baseClass}__head`}>
              <Avatar size="lg" user={menuUser} />
              <div className={`${baseClass}__who`}>
                <span className={`${baseClass}__name`}>{displayName}</span>
                {menuUser.email && displayName !== menuUser.email && (
                  <span className={`${baseClass}__email`}>{menuUser.email}</span>
                )}
                {roleLabel && <span className={`${baseClass}__role`}>{roleLabel}</span>}
              </div>
            </div>
            <div className={`${baseClass}__schemes`}>
              {/* One compact row; the 3 × 3 swatch grid opens under it. */}
              <button
                aria-controls={`${menuId}-schemes`}
                aria-expanded={schemesOpen}
                className={`${baseClass}__item ${baseClass}__scheme-toggle`}
                onClick={() => setSchemesOpen((v) => !v)}
                role="menuitem"
                type="button"
              >
                <PaletteIcon />
                <span className={`${baseClass}__scheme-toggle-label`}>Color Scheme</span>
                <span aria-hidden="true" className={`${baseClass}__swatches ${baseClass}__swatches--mini`}>
                  {getColorScheme(scheme).swatches.map((color, i) => (
                    <span key={i} style={{ background: color }} />
                  ))}
                </span>
                <span className={`${baseClass}__scheme-current`}>{getColorScheme(scheme).label}</span>
                <svg
                  aria-hidden="true"
                  className={`${baseClass}__chevron${schemesOpen ? ` ${baseClass}__chevron--open` : ''}`}
                  height="10"
                  viewBox="0 0 10 6"
                  width="10"
                >
                  <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
              {schemesOpen ? (
                <div aria-label="Color scheme" className={`${baseClass}__scheme-grid`} id={`${menuId}-schemes`} role="group">
                  {COLOR_SCHEMES.map((s) => (
                    <button
                      aria-checked={scheme === s.id}
                      className={`${baseClass}__scheme${scheme === s.id ? ` ${baseClass}__scheme--active` : ''}`}
                      key={s.id}
                      onClick={() => chooseScheme(s.id)}
                      role="menuitemradio"
                      title={s.label}
                      type="button"
                    >
                      <span aria-hidden="true" className={`${baseClass}__swatches`}>
                        {s.swatches.map((color, i) => (
                          <span key={i} style={{ background: color }} />
                        ))}
                      </span>
                      <span className={`${baseClass}__scheme-name`}>{s.label}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className={`${baseClass}__items`}>
              <Link
                className={`${baseClass}__item`}
                href={profileHref}
                onClick={() => close()}
                prefetch={false}
                role="menuitem"
                title="Edit Profile"
              >
                <EditProfileIcon />
                <span>Edit Profile</span>
              </Link>
              <Link
                className={`${baseClass}__item ${baseClass}__item--danger`}
                href={logoutHref}
                onClick={() => close()}
                prefetch={false}
                role="menuitem"
                title="Log out"
              >
                <LogoutIcon />
                <span>Log out</span>
              </Link>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <>
      <button
        aria-controls={menuId}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`${baseClass}__trigger${open ? ` ${baseClass}__trigger--open` : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        ref={anchorRef}
        title="Account"
        type="button"
      >
        <span className={`${baseClass}__howdy`}>Howdy, {displayName.split(/[\s@]/)[0]}</span>
        <Avatar size="sm" user={menuUser} />
      </button>
      {menu}
    </>
  )
}

function EditProfileIcon() {
  return (
    <svg aria-hidden="true" className={`${baseClass}__icon`} fill="none" height="18" viewBox="0 0 24 24" width="18">
      <circle cx="10" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 20c0-3.3 2.9-6 6.5-6 1 0 1.9.2 2.7.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <path
        d="M17.6 13.4l2 2-4.8 4.8-2.5.5.5-2.5 4.8-4.8z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function PaletteIcon() {
  return (
    <svg aria-hidden="true" className={`${baseClass}__icon`} fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path
        d="M12 3a9 9 0 100 18c1.1 0 1.7-.8 1.7-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.6 1.7-1.6H16a5 5 0 005-5C21 6.4 17 3 12 3z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="7.5" cy="11" fill="currentColor" r="1.2" />
      <circle cx="10" cy="7" fill="currentColor" r="1.2" />
      <circle cx="15" cy="7.5" fill="currentColor" r="1.2" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" className={`${baseClass}__icon`} fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <path d="M10 8l-4 4 4 4M6 12h10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}
