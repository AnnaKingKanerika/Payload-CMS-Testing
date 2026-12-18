import { postgresAdapter } from '@payloadcms/db-postgres'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { defaultEditor } from './lexical/editor'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { editorsOrSEO } from './access'
import { CaseStudies } from './collections/CaseStudies'
import { FormSubmissions } from './collections/FormSubmissions'
import { NotFoundLog } from './collections/NotFoundLog'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Containers } from './collections/Containers'
import { Popups } from './collections/Popups'
import { CustomCode } from './collections/CustomCode'
import { YouTubeFeeds } from './collections/YouTubeFeeds'
import { PodcastFeeds } from './collections/PodcastFeeds'
import { ReuseTemplates } from './collections/ReuseTemplates'
import { Checklists, DataSheets, PillarPages } from './collections/Resources'
import { taxonomyCollections } from './collections/taxonomies'
import { Users } from './collections/Users'
import { Webinars } from './collections/Webinars'
import { GeneralSettings } from './globals/GeneralSettings'
import { MediaSettings } from './globals/MediaSettings'
import { Permalinks } from './globals/Permalinks'
import { EmailSettings } from './globals/EmailSettings'
import { Integrations } from './globals/Integrations'
import { AdditionalCss } from './globals/AdditionalCss'
import { Appearance } from './globals/Appearance'
import { SEO_DEFAULTS, SEO_SETTINGS_SLUG, SeoSettings } from './globals/SeoSettings'
import { emailAdapter } from './lib/email/adapter'
import { checkRedirectBeforeChange, queryDefault, redirectFields, revalidateAfterChange, revalidateAfterDelete } from './lib/redirects/fields'
import { validateSchemaCode } from './lib/site/schemaCode'
import { isSchemaType, SCHEMA_TYPES } from './lib/site/schemaTypes'
import { formBuilder, importExport } from './plugins'
import { siteCachePlugin } from './lib/site/siteCache'
import { ElContainerBlock, ElWidgetBlock } from './elementor/blocks'
import { primeLocationRules } from './lib/admin/locationRules'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/** Every WordPress post type that has Yoast SEO and can be a redirect target. */
const contentSlugs = [
  'posts',
  'pages',
  'case-studies',
  'checklists',
  'data-sheets',
  'pillar-pages',
  'webinars',
] as const

export default buildConfig({
  // Image / file fields show one "Choose Media" button (the Media popup can also upload);
  // the separate "Create New" button is hidden in custom.scss.
  i18n: {
    translations: {
      en: {
        fields: { chooseFromExisting: 'Choose Media' },
        // Two people opening the same page / post: "[Name] is already working on it" — Take Over / Back
        // (Payload's document locking; the dialog's layout is in src/app/(payload)/custom.scss).
        general: {
          documentLocked: 'Already being edited',
          currentlyEditing: 'is already working on it.',
          takeOver: 'Take Over',
          goBack: 'Back',
        },
      },
    },
  },
  admin: {
    user: Users.slug,
    // Local dev only: skip the login screen and sign in as DEV_AUTO_LOGIN_EMAIL (set in .env).
    // Never active on Vercel: builds there always run with NODE_ENV=production.
    autoLogin:
      process.env.NODE_ENV !== 'production' && process.env.DEV_AUTO_LOGIN_EMAIL
        ? { email: process.env.DEV_AUTO_LOGIN_EMAIL, prefillOnly: false }
        : false,
    // Always in the import map, also when it is generated without a Blob token (local dev):
    // Vercel Blob's browser upload handler, used on Vercel (clientUploads).
    dependencies: {
      vercelBlobClientUploadHandler: {
        path: '@payloadcms/storage-vercel-blob/client#VercelBlobClientUploadHandler',
        type: 'component',
      },
    },
    // Always light, like WordPress: grey page, white boxes, also on the login screen.
    // Also hides Payload's Light/Dark/Auto choice on the Account page.
    theme: 'light',
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · Kanerika CMS',
      // Kanerika site icons, copied from kanerika.com into public/brand.
      icons: [
        { rel: 'icon', type: 'image/png', sizes: '32x32', url: '/brand/favicon-32.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', url: '/brand/favicon-192.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', url: '/brand/apple-touch-icon.png' },
      ],
    },
    components: {
      // WordPress-style admin bar on top of every admin page: Kanerika (the website) and Search.
      // ColorScheme first: it sets the user's colour scheme (Account menu > Color Scheme) before paint.
      // LockedByName: the "already working on it" dialog names the person instead of their e-mail.
      header: ['/components/admin/ColorScheme#ColorScheme', '/components/admin/AdminBar#AdminBar', '/components/admin/LockedByName#LockedByName', '/components/admin/NavigationProgress#AdminNavigationProgress', '/components/admin/Appearance/AppearanceStyles#AppearanceStyles'],
      graphics: {
        Logo: '/components/admin/Brand#Logo',
        Icon: '/components/admin/Brand#Icon',
      },
      // WordPress-style sidebar: Dashboard link, Posts/Pages/Webinars submenus, taxonomies under Posts.
      Nav: '/components/admin/Nav#Nav',
      views: {
        // Box dashboard with drag and drop and per-user Screen Options.
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
        // Payload Plugins: the plugins of this CMS and where each is set up.
        plugins: { Component: '/components/admin/Plugins#PluginsView', path: '/plugins' },
      },
    },
  },
  collections: [
    Posts,
    Pages,
    CaseStudies,
    Checklists,
    DataSheets,
    PillarPages,
    Webinars,
    ReuseTemplates,
    Containers,
    Popups,
    CustomCode,
    YouTubeFeeds,
    PodcastFeeds,
    FormSubmissions,
    // Tools → 404 Log: addresses visitors opened that have no page (src/collections/NotFoundLog.ts).
    NotFoundLog,
    ...taxonomyCollections,
    Media,
    Users,
  ],
  globals: [GeneralSettings, Permalinks, MediaSettings, SeoSettings, EmailSettings, Appearance, AdditionalCss, Integrations],
  // Elementor layout blocks of the migrated pages (src/elementor/blocks.ts), referenced by slug so
  // a layout container can hold containers at any depth.
  blocks: [ElContainerBlock, ElWidgetBlock],
  // SMTP from environment variables only (src/lib/email/adapter.ts); none set: emails go to the log.
  email: emailAdapter(),
  // Scheduled publishing: a job per scheduled post, run every minute while the server is up.
  // On a host without a long-running server, call GET /api/payload-jobs/run every minute
  // with "Authorization: Bearer <CRON_SECRET>" instead (and set PAYLOAD_JOBS_AUTORUN=false).
  jobs: {
    autoRun: [{ cron: '* * * * *', limit: 50, queue: 'default' }],
    shouldAutoRun: () => process.env.PAYLOAD_JOBS_AUTORUN !== 'false',
    access: {
      run: ({ req }) =>
        Boolean(req.user) ||
        (Boolean(process.env.CRON_SECRET) && req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`),
    },
  },
  editor: defaultEditor,
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // PAYLOAD_NO_PUSH=1: import / maintenance scripts leave the database structure alone (the dev
    // server's schema push already did it; a second push from a script locks tables it is reading).
    ...(process.env.PAYLOAD_NO_PUSH === '1' ? { push: false } : {}),
  }),
  sharp,
  // Loads category slugs and page paths for the ACF location rules (src/lib/admin/locationRules.ts).
  onInit: async (payload) => {
    await primeLocationRules(payload)
  },
  plugins: [
    // Media files on Vercel Blob when BLOB_READ_WRITE_TOKEN is set (Vercel); otherwise the local
    // media folder. clientUploads: the browser uploads straight to Blob (Vercel's request size
    // limit would block large files). URLs stay /api/media/file/... as before.
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      // The plugin's media columns (prefix, _objectKey) exist everywhere, also locally without a
      // token, so local dev, migrations and Vercel share one schema.
      alwaysInsertFields: true,
      // Exports and imports (Import/Export plugin) are files too: on Vercel they go to Blob.
      collections: { media: true, exports: true, imports: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
      clientUploads: true,
    }),
    // Yoast SEO equivalent: SEO tab with title, description, image + Yoast's extra fields.
    seoPlugin({
      collections: [...contentSlugs],
      uploadsCollection: 'media',
      // Off: the SEO fields are a box below the editor (Gutenberg + Yoast style), not a tab.
      // The stored data (`meta`) is the same either way.
      tabbedUI: false,
      // "Generate" buttons: the site name, separator and default description of Tools → Payload SEO.
      generateTitle: async ({ doc, req }) => {
        const [s, general] = await Promise.all([
          req.payload.findGlobal({ slug: SEO_SETTINGS_SLUG, depth: 0, req }).catch(() => null),
          req.payload.findGlobal({ slug: 'general-settings', depth: 0, req }).catch(() => null),
        ])
        // Empty SEO site name: Settings → General "Site Title" (as on the website).
        const site = s?.siteName?.trim() || general?.siteTitle?.trim() || SEO_DEFAULTS.siteName
        return doc?.title ? `${doc.title} ${s?.separator || SEO_DEFAULTS.separator} ${site}` : site
      },
      // Search preview: the page's real address (permalink settings, category, parent page).
      generateURL: async ({ doc, collectionSlug }) => {
        // Loaded at run time: the site's data helpers import this config themselves.
        const [{ getLinker }, { docPath }, { absoluteUrl }] = await Promise.all([
          import('./lib/site/data'),
          import('./lib/site/routes'),
          import('./lib/site/siteUrl'),
        ])
        try {
          return absoluteUrl(docPath(await getLinker(), collectionSlug ?? 'pages', doc as never))
        } catch {
          return absoluteUrl('/')
        }
      },
      generateDescription: async ({ doc, req }) => {
        if (typeof doc?.excerpt === 'string' && doc.excerpt.trim()) return doc.excerpt.trim()
        const s = await req.payload.findGlobal({ slug: SEO_SETTINGS_SLUG, depth: 0, req }).catch(() => null)
        return s?.defaultDescription || ''
      },
      fields: ({ defaultFields }) => [
        // The search preview follows the slug and categories as they change (the plugin's own one
        // only works out the address when the editor opens).
        ...defaultFields.map((f) =>
          'name' in f && f.name === 'preview' && f.type === 'ui'
            ? {
                ...f,
                admin: {
                  ...f.admin,
                  components: {
                    Field: {
                      path: '/components/admin/SeoPreview#SeoPreview',
                      clientProps: (f.admin?.components?.Field as { clientProps?: Record<string, unknown> } | undefined)?.clientProps,
                    },
                  },
                },
              }
            : f,
        ),
        { name: 'focusKeyphrase', label: 'Focus Keyphrase', type: 'text' },
        {
          // Yoast's "Cornerstone content" switch: marks the site's most important, most complete articles.
          name: 'cornerstone',
          label: 'This article is cornerstone content',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'Your most important, most complete articles: the ones other posts should link to.',
          },
        },
        {
          name: 'canonical',
          label: 'Canonical URL',
          type: 'text',
          admin: { description: 'Leave empty to use the page URL.' },
        },
        {
          name: 'robots',
          label: 'Search Engine Visibility',
          type: 'group',
          fields: [
            { name: 'noindex', label: 'noindex', type: 'checkbox' },
            { name: 'nofollow', label: 'nofollow', type: 'checkbox' },
          ],
        },
        {
          name: 'og',
          label: 'Social (Open Graph)',
          type: 'group',
          fields: [
            { name: 'title', label: 'OG Title', type: 'text' },
            { name: 'description', label: 'OG Description', type: 'textarea' },
          ],
        },
        {
          // Stored as text, chosen from a dropdown (SelectText): JSON-LD @type of the article markup.
          name: 'schemaType',
          label: 'Schema Article Type',
          type: 'text',
          validate: (value: unknown) => !value || isSchemaType(value) || 'Choose a type from the list.',
          admin: {
            description: 'Structured data for search engines. Empty: Blog Posting for posts, none for other pages.',
            components: { Field: '/components/admin/SelectText#SelectText' },
            custom: { options: SCHEMA_TYPES },
          },
        },
        {
          // This page's own JSON-LD (FAQ, Service, Product, Event, HowTo…), next to the automatic ones.
          name: 'customSchema',
          label: 'Schema code',
          type: 'code',
          validate: validateSchemaCode,
          admin: {
            language: 'json',
            description:
              'Structured data for this page only. Paste the code with or without the <script> tags; several blocks are fine. Code for every page goes in Tools → Payload SEO → Schema.',
          },
        },
      ],
    }),
    // Redirection + Yoast Redirects equivalent. Rules are stored here; the website applies them.
    redirectsPlugin({
      collections: [...contentSlugs],
      // 307 / 308 as in Redirection; the plugin has no 410, so the options are listed here (410 = Gone:
      // no New URL, the website answers "Gone"; see src/lib/redirects/fields.ts and src/proxy.ts).
      redirectTypes: ['301', '302', '307', '308'],
      redirectTypeFieldOverride: {
        options: [
          { label: '301 - Moved permanently', value: '301' },
          { label: '302 - Found (temporary)', value: '302' },
          { label: '307 - Temporary redirect', value: '307' },
          { label: '308 - Permanent redirect', value: '308' },
          { label: '410 - Gone (no redirect)', value: '410' },
        ],
      },
      overrides: {
        admin: {
          group: 'Tools',
          useAsTitle: 'from',
          // "Old URL" and "New URL" (the custom URL, or the URL of the chosen page / post).
          defaultColumns: ['from', 'newUrl', 'type', 'enabled', 'isPattern', 'note'],
          // List laid out like WordPress's Redirection plugin (with the "How to use redirects" guide);
          // the guide popup is on the edit screen too.
          components: {
            views: { list: { Component: '/components/admin/RedirectsList#RedirectsList' } },
            edit: { beforeDocumentControls: [{ path: '/components/admin/HelpGuide#HelpGuide', clientProps: { topic: 'redirects' } }] },
          },
          description:
            'Sends visitors from an Old URL (e.g. /old-page/) to a New URL. A redirect wins over a page at the same address, as in WordPress. Click "How to use redirects" for the full guide.',
        },
        // Before a save: no second rule for the same Old URL, no redirect to itself, no loops.
        // A change rebuilds the proxy's cached rule set (/next/redirect-rules).
        hooks: { beforeChange: [checkRedirectBeforeChange], afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
        // WordPress Redirection extras: pattern (regex) rules and a note on why a rule exists.
        fields: ({ defaultFields }) => [
          // Old URL → New URL summary box, clearer labels and the computed New URL column.
          ...redirectFields({ defaultFields }),
          {
            name: 'isPattern',
            // Redirection's "Match Type": URL only (unticked) or Regex (ticked).
            label: 'Regex (match many URLs with a pattern)',
            type: 'checkbox',
            defaultValue: false,
            admin: {
              position: 'sidebar',
              description:
                'The Old URL is a regular expression, e.g. ^/datasheet-page/(.+)$, and the New URL can use $1, $2 for the matched parts. Checked after exact addresses, case-insensitive.',
            },
          },
          { name: 'note', label: 'Note', type: 'text', defaultValue: queryDefault('note', 200), admin: { position: 'sidebar', description: 'Why this redirect exists (not shown on the site).' } },
        ],
        access: {
          read: () => true,
          create: editorsOrSEO,
          update: editorsOrSEO,
          delete: editorsOrSEO,
        },
      },
    }),
    // Form Builder and Import/Export (src/plugins).
    formBuilder,
    importExport,
    // Last: clears the cached website pages after content changes, in every collection above.
    siteCachePlugin,
  ],
})
