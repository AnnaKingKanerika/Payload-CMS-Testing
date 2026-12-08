import type { ServerProps, SanitizedPermissions } from 'payload'

import { NavHamburger, NavWrapper } from '@payloadcms/next/client'
import { formatAdminURL, PREFERENCE_KEYS } from 'payload/shared'
import React from 'react'

import {
  navMenu,
  SUBMENU_PREF_KEY,
  type MenuGlobalConfig,
  type MenuLinkConfig,
  type MenuUserLinkConfig,
  type MenuViewConfig,
  type NavGroupData,
  type NavLink,
  type NavParent,
} from './menu'
import { NavClient } from './NavClient'

const baseClass = 'nav'

type Label = unknown
type I18nLike = { language?: string; t: (key: string) => string }

/** Resolves a Payload label (string, i18n record or function) to a string. */
const resolveLabel = (label: Label, i18n: I18nLike, fallback: string): string => {
  if (typeof label === 'string') return label
  if (typeof label === 'function') return String(label({ i18n, t: i18n.t }))
  if (label && typeof label === 'object') {
    const record = label as Record<string, string>
    return record[i18n.language ?? 'en'] ?? Object.values(record)[0] ?? fallback
  }
  return fallback
}

type NavProps = ServerProps & {
  visibleEntities?: { collections: string[]; globals: string[] }
}

export async function Nav(props: NavProps) {
  const { payload, permissions, user, visibleEntities } = props
  const i18n = props.i18n as unknown as I18nLike
  if (!payload?.config) return null

  const { config } = payload
  const adminRoute = config.routes.admin
  const perms = permissions as SanitizedPermissions | undefined
  const visibleCollections = new Set(visibleEntities?.collections ?? [])
  const visibleGlobals = new Set(visibleEntities?.globals ?? [])

  const collectionsBySlug = new Map<string, (typeof config.collections)[number]>(
    config.collections.map((c) => [c.slug, c]),
  )
  const canRead = (slug: string) =>
    visibleCollections.has(slug) && Boolean(perms?.collections?.[slug]?.read)
  const canCreate = (slug: string) =>
    visibleCollections.has(slug) && Boolean(perms?.collections?.[slug]?.create)

  const listed = new Set<string>()

  const toLink = (cfg: MenuLinkConfig): NavLink | null => {
    const collection = collectionsBySlug.get(cfg.collection)
    if (!collection) return null
    listed.add(cfg.collection)
    const view = cfg.view ?? 'list'
    if (view === 'create' ? !canCreate(cfg.collection) : !canRead(cfg.collection)) return null
    const base = formatAdminURL({ adminRoute, path: `/collections/${cfg.collection}` })
    return {
      kind: 'link',
      id: `nav-${cfg.collection}${view === 'create' ? '-create' : ''}`,
      label: cfg.label ?? resolveLabel(collection.labels?.plural, i18n, cfg.collection),
      // base already ends in "/" (trailingSlash): "posts//create" cost an extra redirect.
      href: view === 'create' ? `${base.replace(/\/+$/, '')}/create/` : base,
      match: view,
    }
  }

  const toUserLink = (cfg: MenuUserLinkConfig): NavLink | null => {
    if (!user) return null
    const href = formatAdminURL({ adminRoute, path: `/collections/${user.collection}/${user.id}` })
    return { kind: 'link', id: `nav-${cfg.userLink}`, label: cfg.label, href, match: 'exact' }
  }

  const listedGlobals = new Set<string>()
  const toGlobalLink = (cfg: MenuGlobalConfig): NavLink | null => {
    const global = config.globals.find((g) => g.slug === cfg.global)
    if (!global) return null
    listedGlobals.add(cfg.global)
    if (!visibleGlobals.has(cfg.global) || !perms?.globals?.[cfg.global]?.read) return null
    return {
      kind: 'link',
      id: `nav-global-${cfg.global}`,
      label: cfg.label ?? resolveLabel(global.label, i18n, cfg.global),
      href: formatAdminURL({ adminRoute, path: `/globals/${cfg.global}` }),
      match: 'list',
    }
  }

  // Custom admin views: shown to every logged-in user (the view itself checks what they may see).
  const toViewLink = (cfg: MenuViewConfig): NavLink | null =>
    user
      ? {
          kind: 'link',
          id: `nav-view${cfg.viewPath.replace(/\W+/g, '-')}`,
          label: cfg.label,
          icon: cfg.icon,
          href: formatAdminURL({ adminRoute, path: cfg.viewPath as `/${string}` }),
          match: 'exact',
        }
      : null

  const resolveLink = (cfg: MenuLinkConfig | MenuUserLinkConfig | MenuGlobalConfig | MenuViewConfig): NavLink | null => {
    if ('viewPath' in cfg) return toViewLink(cfg)
    if ('userLink' in cfg) return toUserLink(cfg)
    if ('global' in cfg) return toGlobalLink(cfg)
    return toLink(cfg)
  }

  const groups: NavGroupData[] = navMenu.map((group) => ({
    label: group.label,
    ungrouped: group.ungrouped,
    items: group.items
      .map((item): NavLink | NavParent | null => {
        if ('parent' in item) {
          const children = item.children.map(resolveLink).filter((c): c is NavLink => Boolean(c))
          if (!children.length) return null
          return { kind: 'parent', id: item.parent, label: item.label, icon: item.icon, children }
        }
        return resolveLink(item)
      })
      .filter((i): i is NavLink | NavParent => Boolean(i)),
  }))

  // Anything not in the menu definition is added to the end of the same list, so nothing is lost.
  const addToGroup = (_groupLabel: string, link: NavLink) => {
    groups[groups.length - 1]?.items.push(link)
  }
  for (const collection of config.collections) {
    if (listed.has(collection.slug) || collection.admin?.group === false) continue
    const link = toLink({ collection: collection.slug })
    if (link) addToGroup(resolveLabel(collection.admin?.group, i18n, 'Collections'), link)
  }
  for (const global of config.globals) {
    if (listedGlobals.has(global.slug)) continue
    if (!visibleGlobals.has(global.slug) || !perms?.globals?.[global.slug]?.read) continue
    if (global.admin?.group === false) continue
    addToGroup(resolveLabel(global.admin?.group, i18n, 'Globals'), {
      kind: 'link',
      id: `nav-global-${global.slug}`,
      label: resolveLabel(global.label, i18n, global.slug),
      href: formatAdminURL({ adminRoute, path: `/globals/${global.slug}` }),
      match: 'list',
    })
  }

  // Saved open/closed state of groups (Payload's own key) and of our submenus.
  let groupPrefs: Record<string, { open?: boolean }> = {}
  let submenuPrefs: Record<string, boolean> = {}
  if (user) {
    try {
      const { docs } = await payload.find({
        collection: 'payload-preferences',
        depth: 0,
        limit: 2,
        pagination: false,
        where: {
          and: [
            { key: { in: [PREFERENCE_KEYS.NAV, SUBMENU_PREF_KEY] } },
            { 'user.relationTo': { equals: user.collection } },
            { 'user.value': { equals: user.id } },
          ],
        },
      })
      for (const doc of docs) {
        const value = doc.value as Record<string, unknown> | null
        if (doc.key === PREFERENCE_KEYS.NAV) {
          groupPrefs = (value?.groups as typeof groupPrefs) ?? {}
        } else if (doc.key === SUBMENU_PREF_KEY) {
          submenuPrefs = (value as typeof submenuPrefs) ?? {}
        }
      }
    } catch {
      // Preferences are cosmetic; render with defaults.
    }
  }

  return (
    <NavWrapper baseClass={baseClass}>
      <nav className={`${baseClass}__wrap`}>
        <NavClient
          dashboardHref={formatAdminURL({ adminRoute, path: '' }) || '/'}
          groupPrefs={groupPrefs}
          groups={groups.filter((g) => g.items.length > 0)}
          submenuPrefs={submenuPrefs}
        />
      </nav>
      <div className={`${baseClass}__header`}>
        <div className={`${baseClass}__header-content`}>
          <NavHamburger baseClass={baseClass} />
        </div>
      </div>
    </NavWrapper>
  )
}
