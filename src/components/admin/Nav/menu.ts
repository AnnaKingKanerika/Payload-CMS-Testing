/**
 * Sidebar structure (WordPress style). Each entry points at an existing collection route;
 * nothing here creates routes or collections. A collection or global that is not listed
 * here still shows up, in its admin.group, so new collections never disappear from the nav.
 */

export type MenuLinkConfig = {
  collection: string
  /** 'list' opens the collection list (default), 'create' opens a new document. */
  view?: 'create' | 'list'
  /** Defaults to the collection's plural label. */
  label?: string
}

/** A link to a page about the logged-in user, not to a collection. */
export type MenuUserLinkConfig = {
  /** 'edit-profile': the user's own document. */
  userLink: 'edit-profile'
  label: string
}

/** A link to a global (a single settings document). */
export type MenuGlobalConfig = {
  global: string
  /** Defaults to the global's label. */
  label?: string
}

/** A link to a custom admin view (admin.components.views), e.g. "/plugins". */
export type MenuViewConfig = {
  viewPath: string
  label: string
}

export type MenuParentConfig = {
  /** Stable key, used to remember whether the submenu is open. */
  parent: string
  label: string
  children: Array<MenuLinkConfig | MenuUserLinkConfig | MenuGlobalConfig | MenuViewConfig>
}

export type MenuItemConfig = MenuLinkConfig | MenuUserLinkConfig | MenuGlobalConfig | MenuViewConfig | MenuParentConfig

export type MenuGroupConfig = {
  label: string
  /** Render the items straight in the sidebar, without a collapsible group heading. */
  ungrouped?: boolean
  items: MenuItemConfig[]
}

/** A custom post type's submenu: "All {plural}" and "Create {singular}". */
const postType = (collection: string, plural: string, singular: string): MenuParentConfig => ({
  parent: collection,
  label: plural,
  children: [
    { collection, label: `All ${plural}` },
    { collection, view: 'create', label: `Create ${singular}` },
  ],
})

export const navMenu: MenuGroupConfig[] = [
  {
    // Content: Posts to Webinars. Sections have no headings, only a line between them.
    label: 'Content',
    ungrouped: true,
    items: [
      {
        parent: 'posts',
        label: 'Posts',
        children: [
          { collection: 'posts', label: 'All Posts' },
          { collection: 'posts', view: 'create', label: 'Create Post' },
          { collection: 'categories' },
          { collection: 'tags' },
          { collection: 'domains' },
          { collection: 'industries' },
          { collection: 'services' },
        ],
      },
      {
        parent: 'pages',
        label: 'Pages',
        children: [
          { collection: 'pages', label: 'All Pages' },
          { collection: 'pages', view: 'create', label: 'Add Page' },
        ],
      },
      postType('case-studies', 'Case Studies', 'Case Study'),
      postType('checklists', 'Checklists', 'Checklist'),
      postType('data-sheets', 'Data Sheets', 'Data Sheet'),
      postType('pillar-pages', 'Pillar Pages', 'Pillar Page'),
      {
        parent: 'webinars',
        label: 'Webinars',
        children: [
          { collection: 'webinars', label: 'All Webinars' },
          { collection: 'webinars', view: 'create', label: 'Add Webinar' },
          { collection: 'webinar-statuses', label: 'Webinar Status' },
        ],
      },
    ],
  },
  {
    // Site management, separated from content by a line.
    label: 'Manage',
    ungrouped: true,
    items: [
      {
        // @reuseTemplates: header, footer and other parts shared by every page.
        parent: 'reuse-templates',
        label: 'Reuse Templates',
        children: [
          { collection: 'reuse-templates', label: 'All Templates' },
          { collection: 'reuse-templates', view: 'create', label: 'Add New' },
          // Sections shown on many pages (e.g. the Get Started form): edit once, updates everywhere.
          { collection: 'containers', label: 'Reusable Containers' },
          // Windows over the website (like Elementor popups): opened by links or by themselves.
          { collection: 'popups', label: 'Popups' },
          // Elementor → Custom Code: tracking tags, chat widgets, small scripts and styles.
          { collection: 'custom-code', label: 'Custom Code' },
        ],
      },
      {
        // Forms (Form Builder plugin) and the answers of every form on the website.
        parent: 'payload-form',
        label: 'Payload Form',
        children: [
          { collection: 'forms', label: 'All Forms' },
          { collection: 'forms', view: 'create', label: 'Create a Form' },
          { collection: 'form-categories', label: 'Form Categories' },
          { collection: 'form-entries', label: 'Submissions' },
        ],
      },
      {
        // A toggle, not a link, like Posts and Pages.
        parent: 'media',
        label: 'Media',
        children: [
          { collection: 'media', label: 'All' },
          { collection: 'media', view: 'create', label: 'Add New' },
          { global: 'media-settings', label: 'Media Settings' },
        ],
      },
      {
        parent: 'users',
        label: 'Users',
        children: [
          { collection: 'users', label: 'All Users' },
          { collection: 'users', view: 'create', label: 'Add New User' },
          { userLink: 'edit-profile', label: 'Edit Profile' },
        ],
      },
      {
        parent: 'settings',
        label: 'Settings',
        children: [
          { global: 'general-settings', label: 'General' },
          { global: 'permalinks', label: 'Permalinks' },
          { global: 'email-settings', label: 'Email' },
          // Keys for outside services, e.g. Google reCAPTCHA v3 (administrators only).
          { global: 'integrations', label: 'Integrations' },
        ],
      },
      {
        // Payload's official plugins (src/plugins, payload.config.ts) and their settings.
        parent: 'plugins',
        label: 'Plugins',
        children: [
          { viewPath: '/plugins', label: 'Installed Plugins' },
          { collection: 'redirects', label: 'Redirects' },
          { global: 'seo-settings', label: 'SEO Settings' },
          // Like Smash Balloon: playlists and channels shown as video grids (src/collections/YouTubeFeeds.ts).
          { collection: 'youtube-feeds', label: 'YouTube Feeds' },
          { collection: 'exports', label: 'Export' },
          { collection: 'imports', label: 'Import' },
        ],
      },
    ],
  },
]

/** Serializable shapes sent to the client component. */
export type NavLink = {
  kind: 'link'
  id: string
  label: string
  href: string
  /** 'list' matches the list and edit routes, 'create' only the create route. */
  match: 'create' | 'exact' | 'list'
}

export type NavParent = {
  kind: 'parent'
  id: string
  label: string
  children: NavLink[]
}

export type NavGroupData = {
  label: string
  ungrouped?: boolean
  items: Array<NavLink | NavParent>
}

/** Preference key for the open/closed state of Posts, Pages, Webinars. */
export const SUBMENU_PREF_KEY = 'nav-submenus'

export const isLinkActive = (link: NavLink, pathname: string): boolean => {
  const path = pathname.replace(/\/$/, '') || '/'
  const href = link.href.replace(/\/$/, '') || '/'
  if (link.match === 'exact') return path === href
  const createHref = link.match === 'create' ? href : `${href}/create`
  const isCreate = path === createHref || path.startsWith(`${createHref}/`)
  if (link.match === 'create') return isCreate
  return !isCreate && (path === href || path.startsWith(`${href}/`))
}

/**
 * Ids of the links to highlight. An exact match (Dashboard, Edit Profile, Preferences) wins
 * over a collection match, so your own profile lights up Edit Profile, not All Users.
 */
export const getActiveLinkIds = (links: NavLink[], pathname: string): Set<string> => {
  const matching = links.filter((link) => isLinkActive(link, pathname))
  const exact = matching.filter((link) => link.match === 'exact')
  return new Set((exact.length ? exact : matching).map((link) => link.id))
}
