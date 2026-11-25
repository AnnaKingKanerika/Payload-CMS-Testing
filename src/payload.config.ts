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
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Containers } from './collections/Containers'
import { ReuseTemplates } from './collections/ReuseTemplates'
import { Checklists, DataSheets, PillarPages } from './collections/Resources'
import { taxonomyCollections } from './collections/taxonomies'
import { Users } from './collections/Users'
import { Webinars } from './collections/Webinars'
import { GeneralSettings } from './globals/GeneralSettings'
import { MediaSettings } from './globals/MediaSettings'
import { Permalinks } from './globals/Permalinks'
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
  i18n: { translations: { en: { fields: { chooseFromExisting: 'Choose Media' } } } },
  admin: {
    user: Users.slug,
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
      // WordPress-style admin bar on top of every admin page: View Frontend, Search, Settings.
      // ColorScheme first: it sets the user's colour scheme (Account menu > Color Scheme) before paint.
      header: ['/components/admin/ColorScheme#ColorScheme', '/components/admin/AdminBar#AdminBar'],
      graphics: {
        Logo: '/components/admin/Brand#Logo',
        Icon: '/components/admin/Brand#Icon',
      },
      // WordPress-style sidebar: Dashboard link, Posts/Pages/Webinars submenus, taxonomies under Posts.
      Nav: '/components/admin/Nav#Nav',
      views: {
        // Box dashboard with drag and drop and per-user Screen Options.
        dashboard: { Component: '/components/admin/Dashboard#Dashboard' },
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
    FormSubmissions,
    ...taxonomyCollections,
    Media,
    Users,
  ],
  globals: [GeneralSettings, Permalinks, MediaSettings],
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
      collections: { media: true },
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
      generateTitle: ({ doc }) => (doc?.title ? `${doc.title} | Kanerika` : 'Kanerika'),
      fields: ({ defaultFields }) => [
        ...defaultFields,
        { name: 'focusKeyphrase', label: 'Focus Keyphrase', type: 'text' },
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
          name: 'schemaType',
          label: 'Schema Article Type',
          type: 'text',
          admin: { description: 'Schema type, e.g. BlogPosting, WebPage.' },
        },
      ],
    }),
    // Redirection + Yoast Redirects equivalent. Rules are stored here; the website applies them.
    redirectsPlugin({
      collections: [...contentSlugs],
      redirectTypes: ['301', '302'],
      overrides: {
        admin: { group: 'Settings' },
        access: {
          read: () => true,
          create: editorsOrSEO,
          update: editorsOrSEO,
          delete: editorsOrSEO,
        },
      },
    }),
  ],
})
