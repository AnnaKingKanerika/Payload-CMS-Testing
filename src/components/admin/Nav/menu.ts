/**
 * Sidebar structure (WordPress style). Each entry points at an existing collection route;
 * nothing here creates routes or collections. A collection or global that is not listed
 * here still shows up, in its admin.group, so new collections never disappear from the nav.
 */

/** Icons of the top-level sidebar entries (drawn in NavIcons.tsx). */
export type NavIconName =
  | 'posts'
  | 'pages'
  | 'caseStudies'
  | 'checklists'
  | 'dataSheets'
  | 'pillarPages'
  | 'webinars'
  | 'templates'
  | 'forms'
  | 'media'
  | 'users'
  | 'settings'
  | 'plugins'
  | 'tools'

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
  /** Icon when the link stands on its own in the sidebar (NavIcons.tsx). */
  icon?: NavIconName
}

export type MenuParentConfig = {
  /** Stable key, used to remember whether the submenu is open. */
  parent: string
  label: string
  /** Icon before the label (NavIcons.tsx). */
  icon?: NavIconName
  children: Array<MenuLinkConfig | MenuUserLinkConfig | MenuGlobalConfig | MenuViewConfig>
}

export type MenuItemConfig = MenuLinkConfig | MenuUserLinkConfig | MenuGlobalConfig | MenuViewConfig | MenuParentConfig

export type MenuGroupConfig = {
  label: string
  /** Render the items straight in the sidebar, without a collapsible group heading. */
  ungrouped?: boolean
  items: MenuItemConfig[]
}

/** Taxonomy collections and their menu labels (the same as in src/fields/shared.ts). */
const TAXONOMY_LABELS: Record<string, string> = {
  categories: 'Categories',
  tags: 'Tags',
  domains: 'Domains',
  industries: 'Industries',
  services: 'Services',
  'webinar-statuses': 'Webinar Status',
}
type TaxonomySlug = keyof typeof TAXONOMY_LABELS

/**
 * Taxonomy links under a content type other than Posts, as WordPress lists each post type's own
 * taxonomies in its menu (edit-tags.php?taxonomy=…&post_type=…). The taxonomies are shared, so the
 * links open the same lists; "?post_type=" keeps each link apart, so opening Tags from Webinars does
 * not also open (highlight) the Posts menu, whose plain links stay the ones that light up.
 */
const taxonomyLinks = (postType: string, taxonomies: TaxonomySlug[]): MenuViewConfig[] =>
  taxonomies.map((t) => ({ viewPath: `/collections/${t}?post_type=${postType}`, label: TAXONOMY_LABELS[t] }))

/** A custom post type's submenu: "All {plural}", "Create {singular}", then its taxonomies. */
const postType = (
  collection: string,
  plural: string,
  singular: string,
  icon: NavIconName,
  taxonomies: TaxonomySlug[] = [],
): MenuParentConfig => ({
  parent: collection,
  label: plural,
  icon,
  children: [
    { collection, label: `All ${plural}` },
    { collection, view: 'create', label: `Create ${singular}` },
    ...taxonomyLinks(collection, taxonomies),
  ],
})

/** The taxonomies of each content type (src/collections: Posts, CaseStudies, Resources, Webinars). */
const ALL_TERMS: TaxonomySlug[] = ['categories', 'tags', 'domains', 'industries', 'services']

export const navMenu: MenuGroupConfig[] = [
  {
    // Content: Media, then Posts to Webinars. Sections have no headings, only a line between them.
    label: 'Content',
    ungrouped: true,
    items: [
      {
        // First, before Posts and Pages. A toggle, not a link, like Posts and Pages.
        parent: 'media',
        label: 'Media',
        icon: 'media',
        children: [
          { collection: 'media', label: 'All' },
          { collection: 'media', view: 'create', label: 'Add New' },
          { global: 'media-settings', label: 'Media Settings' },
        ],
      },
      {
        parent: 'posts',
        label: 'Posts',
        icon: 'posts',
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
        icon: 'pages',
        children: [
          { collection: 'pages', label: 'All Pages' },
          { collection: 'pages', view: 'create', label: 'Add Page' },
        ],
      },
      postType('case-studies', 'Case Studies', 'Case Study', 'caseStudies', ALL_TERMS),
      postType('checklists', 'Checklists', 'Checklist', 'checklists', ALL_TERMS),
      postType('data-sheets', 'Data Sheets', 'Data Sheet', 'dataSheets', ['categories']),
      postType('pillar-pages', 'Pillar Pages', 'Pillar Page', 'pillarPages', ['categories']),
      {
        parent: 'webinars',
        label: 'Webinars',
        icon: 'webinars',
        children: [
          { collection: 'webinars', label: 'All Webinars' },
          { collection: 'webinars', view: 'create', label: 'Add Webinar' },
          { collection: 'webinar-statuses', label: 'Webinar Status' },
          ...taxonomyLinks('webinars', ['domains', 'industries', 'services', 'tags', 'categories']),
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
        icon: 'templates',
        children: [
          { collection: 'reuse-templates', label: 'All Templates' },
          { collection: 'reuse-templates', view: 'create', label: 'Add New' },
          // Sections shown on many pages (e.g. the Get Started form): edit once, updates everywhere.
          { collection: 'containers', label: 'Reusable Containers' },
          // Windows over the website (booking / webinar registration).
          { collection: 'popups', label: 'Popups' },
        ],
      },
      {
        // Forms (Form Builder plugin) and the answers of every form on the website.
        parent: 'payload-form',
        label: 'Payload Form',
        icon: 'forms',
        children: [
          { collection: 'forms', label: 'All Forms' },
          { collection: 'forms', view: 'create', label: 'Create a Form' },
          { collection: 'form-categories', label: 'Form Categories' },
          { collection: 'form-entries', label: 'Submissions' },
        ],
      },
      {
        parent: 'users',
        label: 'Users',
        icon: 'users',
        children: [
          { collection: 'users', label: 'All Users' },
          { collection: 'users', view: 'create', label: 'Add New User' },
          { userLink: 'edit-profile', label: 'Edit Profile' },
        ],
      },
      {
        parent: 'settings',
        label: 'Settings',
        icon: 'settings',
        children: [
          { global: 'general-settings', label: 'General' },
          { global: 'email-settings', label: 'Email SMTP' },
          { global: 'permalinks', label: 'Permalinks' },
          // Keys for outside services, e.g. Google reCAPTCHA v3 (administrators only).
          { global: 'integrations', label: 'Integrations' },
          // Import/Export plugin (src/plugins).
          { collection: 'imports', label: 'Import' },
          { collection: 'exports', label: 'Export' },
        ],
      },
      // Payload's official plugins (src/plugins, payload.config.ts): one page, where each is set up.
      { viewPath: '/plugins', label: 'Payload Plugins', icon: 'plugins' },
      {
        parent: 'tools',
        label: 'Tools',
        icon: 'tools',
        children: [
          { collection: 'redirects', label: 'Redirects' },
          // Addresses visitors opened that have no page: make redirects for them (src/collections/NotFoundLog.ts).
          { collection: 'not-found-log', label: '404 Log' },
          { global: 'seo-settings', label: 'Payload SEO' },
          // WordPress → Appearance: buttons, headings, body text, colours, fonts and layout, edited once for every page (src/globals/Appearance.ts).
          { global: 'appearance', label: 'Appearance' },
          { global: 'additional-css', label: 'Additional CSS' },
          // Like Smash Balloon: playlists and channels shown as video grids (src/collections/YouTubeFeeds.ts).
          { collection: 'youtube-feeds', label: 'YouTube Playlists' },
          // Every episode of a podcast (its RSS feed) as cards that play in place (src/collections/PodcastFeeds.ts).
          { collection: 'podcast-feeds', label: 'Podcast Episodes' },
          // Elementor → Custom Code: tracking tags, chat widgets, small scripts and styles (administrators only).
          { collection: 'custom-code', label: 'Custom Codes' },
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
  icon?: NavIconName
  href: string
  /** 'list' matches the list and edit routes, 'create' only the create route. */
  match: 'create' | 'exact' | 'list'
}

export type NavParent = {
  kind: 'parent'
  id: string
  label: string
  icon?: NavIconName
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
