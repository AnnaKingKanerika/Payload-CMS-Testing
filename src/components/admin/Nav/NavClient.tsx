'use client'

import { ChevronIcon, Link, NavGroup, usePreferences } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import React, { useCallback, useEffect, useId, useMemo, useState } from 'react'

import { getActiveLinkIds, SUBMENU_PREF_KEY, type NavGroupData, type NavLink, type NavParent } from './menu'
import './index.scss'

const baseClass = 'nav'

type Props = {
  dashboardHref: string
  groupPrefs: Record<string, { open?: boolean }>
  groups: NavGroupData[]
  submenuPrefs: Record<string, boolean>
}

export function NavClient({ dashboardHref, groupPrefs, groups, submenuPrefs }: Props) {
  const pathname = usePathname() ?? ''
  const { setPreference } = usePreferences()

  const saveSubmenu = useCallback(
    (id: string, open: boolean) => {
      void setPreference(SUBMENU_PREF_KEY, { [id]: open }, true)
    },
    [setPreference],
  )

  const dashboardLink: NavLink = {
    kind: 'link',
    id: 'nav-dashboard',
    label: 'Dashboard',
    href: dashboardHref,
    match: 'exact',
  }

  const activeIds = useMemo(() => {
    const links: NavLink[] = [dashboardLink]
    for (const group of groups) {
      for (const item of group.items) {
        if (item.kind === 'parent') links.push(...item.children)
        else links.push(item)
      }
    }
    return getActiveLinkIds(links, pathname)
    // dashboardLink is rebuilt each render from dashboardHref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardHref, groups, pathname])

  return (
    <>
      <div className="kc-nav__top">
        <NavItemLink
          activeIds={activeIds}
          className="kc-nav__dashboard"
          icon={<DashboardIcon />}
          link={dashboardLink}
          pathname={pathname}
        />
      </div>
      {groups.map((group) => {
        const items = group.items.map((item) =>
          item.kind === 'parent' ? (
            <NavSubmenu
              activeIds={activeIds}
              item={item}
              key={item.id}
              onToggle={saveSubmenu}
              pathname={pathname}
              savedOpen={submenuPrefs?.[item.id]}
            />
          ) : (
            <NavItemLink activeIds={activeIds} key={item.id} link={item} pathname={pathname} />
          ),
        )
        return group.ungrouped ? (
          <div className="kc-nav__ungrouped" key={group.label}>
            {items}
          </div>
        ) : (
          <NavGroup isOpen={groupPrefs?.[group.label]?.open} key={group.label} label={group.label}>
            {items}
          </NavGroup>
        )
      })}
    </>
  )
}

function NavItemLink({
  activeIds,
  className,
  icon,
  link,
  pathname,
  tabIndex,
}: {
  activeIds: Set<string>
  className?: string
  icon?: React.ReactNode
  link: NavLink
  pathname: string
  tabIndex?: number
}) {
  const active = activeIds.has(link.id)
  const classes = [`${baseClass}__link`, className, active && 'kc-nav__link--active'].filter(Boolean).join(' ')
  const label = (
    <>
      {active && <div className={`${baseClass}__link-indicator`} />}
      {icon}
      <span className={`${baseClass}__link-label`}>{link.label}</span>
    </>
  )
  // Same convention as Payload's nav: the current page is not a link.
  if (pathname.replace(/\/$/, '') === link.href.replace(/\/$/, '')) {
    return (
      <div aria-current="page" className={classes} id={link.id}>
        {label}
      </div>
    )
  }
  return (
    <Link className={classes} href={link.href} id={link.id} prefetch={false} tabIndex={tabIndex}>
      {label}
    </Link>
  )
}

/** A parent menu (Posts, Pages, Webinars): a toggle, never a link. */
function NavSubmenu({
  activeIds,
  item,
  onToggle,
  pathname,
  savedOpen,
}: {
  activeIds: Set<string>
  item: NavParent
  onToggle: (id: string, open: boolean) => void
  pathname: string
  savedOpen?: boolean
}) {
  const hasActiveChild = item.children.some((child) => activeIds.has(child.id))
  const [open, setOpen] = useState<boolean>(hasActiveChild || Boolean(savedOpen))
  const contentId = useId()

  // Open the parent when the user lands on one of its pages.
  useEffect(() => {
    if (hasActiveChild) setOpen(true)
  }, [hasActiveChild])

  const toggle = () => {
    const next = !open
    setOpen(next)
    onToggle(item.id, next)
  }

  return (
    <div className={`kc-nav__parent${open ? ' kc-nav__parent--open' : ''}${hasActiveChild ? ' kc-nav__parent--current' : ''}`}>
      <button
        aria-controls={contentId}
        aria-expanded={open}
        className="kc-nav__parent-toggle"
        id={`nav-parent-${item.id}`}
        onClick={toggle}
        type="button"
      >
        <span className={`${baseClass}__link-label`}>{item.label}</span>
        <ChevronIcon className="kc-nav__chevron" direction={open ? 'up' : 'down'} />
      </button>
      <div className="kc-nav__submenu" id={contentId}>
        <div className="kc-nav__submenu-inner" inert={!open}>
          {item.children.map((child) => (
            <NavItemLink
              activeIds={activeIds}
              className="kc-nav__sublink"
              key={child.id}
              link={child}
              pathname={pathname}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function DashboardIcon() {
  return (
    <svg aria-hidden="true" className="kc-nav__icon" fill="none" height="16" viewBox="0 0 16 16" width="16">
      <rect height="6" rx="1" stroke="currentColor" strokeWidth="1.4" width="6" x="1.5" y="1.5" />
      <rect height="6" rx="1" stroke="currentColor" strokeWidth="1.4" width="6" x="8.5" y="1.5" />
      <rect height="6" rx="1" stroke="currentColor" strokeWidth="1.4" width="6" x="1.5" y="8.5" />
      <rect height="6" rx="1" stroke="currentColor" strokeWidth="1.4" width="6" x="8.5" y="8.5" />
    </svg>
  )
}

