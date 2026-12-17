import type { GlobalConfig } from 'payload'

import { editorsOrSEO } from '../access'
import { DEFAULT_LLMS_TXT } from '../lib/site/llms'
import { DEFAULT_ROBOTS_TXT, validateRobotsTxt } from '../lib/site/robots'
import { validateSchemaCode } from '../lib/site/schemaCode'

export const SEO_SETTINGS_SLUG = 'seo-settings'

/** Defaults used when a setting is empty (and before the settings are first saved). */
export const SEO_DEFAULTS = {
  siteName: 'Kanerika',
  separator: '|',
  twitterHandle: '@kanerikaSoft',
} as const

/** Kanerika's profiles (kanerika.com's Organization schema "sameAs"), used until the settings are saved. */
export const SOCIAL_DEFAULTS = {
  linkedin: 'https://www.linkedin.com/company/kanerika/',
  instagram: 'https://www.instagram.com/kanerika_inc/',
  youtube: 'https://www.youtube.com/@kanerikainc/',
  facebook: 'https://www.facebook.com/people/Kanerika/100065296068420/',
} as const

/** kanerika.com's Pinterest site verification tag (p:domain_verify), kept so the site stays verified. */
export const PINTEREST_VERIFY_DEFAULT = 'c11680bb67b8a3474493156f0499e730'

/** Content types a schema can be assigned to (More schemas). */
export const SCHEMA_CONTENT_TYPES = [
  { label: 'Pages', value: 'pages' },
  { label: 'Posts (blogs, glossary, whitepapers…)', value: 'posts' },
  { label: 'Case Studies', value: 'case-studies' },
  { label: 'Webinars', value: 'webinars' },
  { label: 'Checklists', value: 'checklists' },
  { label: 'Data Sheets', value: 'data-sheets' },
  { label: 'Pillar Pages', value: 'pillar-pages' },
  { label: 'Category and tag pages', value: 'archive' },
  { label: 'Author pages', value: 'author' },
  { label: 'Home page', value: 'home' },
]

const url = (value: unknown) => !value || (typeof value === 'string' && /^https?:\/\/\S+$/i.test(value.trim())) || 'Enter the full address, starting with https://'

const social = (name: keyof typeof SOCIAL_DEFAULTS, label: string, example: string) => ({
  name,
  label,
  type: 'text' as const,
  defaultValue: SOCIAL_DEFAULTS[name],
  validate: url,
  admin: { width: '50%', placeholder: example },
})

const verification = (name: string, label: string, description: string, defaultValue?: string) => ({
  name,
  label,
  type: 'text' as const,
  ...(defaultValue ? { defaultValue } : {}),
  // A pasted whole tag (<meta … content="abc">) keeps only the code.
  hooks: { beforeChange: [({ value }: { value?: unknown }) => (typeof value === 'string' ? (value.match(/content=["']([^"']+)["']/i)?.[1] ?? value).trim() : value)] },
  admin: { width: '50%', description },
})

/**
 * SEO plugin settings (Tools → Payload SEO), like Yoast's "Search Appearance": the site name and
 * separator in every page title, the fallback description and share image, the X (Twitter) handle,
 * and a switch that hides the whole site from search engines (for a test site).
 * Per-page values are in each page's SEO box; these are only the defaults.
 */
export const SeoSettings: GlobalConfig = {
  slug: SEO_SETTINGS_SLUG,
  label: 'Payload SEO',
  admin: {
    group: 'Tools',
    description: 'Site-wide SEO defaults. Each post or page can override them in its own SEO box.',
  },
  access: { read: () => true, update: editorsOrSEO },
  // History of every save (robots.txt, schema, llms.txt...), so a bad change can be restored.
  versions: { max: 50 },
  fields: [
    {
      type: 'tabs',
      // Tabs without names: the values stay where they were (no change to saved data).
      tabs: [
        {
          label: 'General',
          fields: [
          {
            type: 'row',
            fields: [
              {
                name: 'siteName',
                label: 'Site name',
                type: 'text',
                defaultValue: SEO_DEFAULTS.siteName,
                admin: { width: '50%', description: 'Added after every page title, e.g. "About us | Kanerika".' },
              },
              {
                name: 'separator',
                label: 'Title separator',
                type: 'select',
                defaultValue: SEO_DEFAULTS.separator,
                options: ['|', '-', '–', '—', '·', '•', '»', '/'].map((s) => ({ label: s, value: s })),
                admin: { width: '50%' },
              },
            ],
          },
          {
            name: 'defaultDescription',
            label: 'Default meta description',
            type: 'textarea',
            admin: { description: 'Used when a page has no meta description and no excerpt.' },
          },
          {
            name: 'defaultImage',
            label: 'Default share image',
            type: 'upload',
            relationTo: 'media',
            admin: { description: 'Shown when a link is shared and the page has no SEO image or featured image (1200×630 works best).' },
          },
          ],
        },
        {
          label: 'Social Profiles',
          description: 'Your company pages. Listed in the Organization schema ("sameAs") so search engines link them to the site.',
          fields: [
            {
              name: 'twitterHandle',
              label: 'X (Twitter) handle',
              type: 'text',
              defaultValue: SEO_DEFAULTS.twitterHandle,
              admin: { width: '50%', description: 'With the @, e.g. @kanerikaSoft. Shown as the site on X link previews.' },
            },
            {
              type: 'row',
              fields: [
                social('linkedin', 'LinkedIn', 'https://www.linkedin.com/company/…'),
                social('instagram', 'Instagram', 'https://www.instagram.com/…'),
              ],
            },
            {
              type: 'row',
              fields: [
                social('youtube', 'YouTube', 'https://www.youtube.com/@…'),
                social('facebook', 'Facebook', 'https://www.facebook.com/…'),
              ],
            },
            {
              name: 'otherProfiles',
              label: 'Other profiles',
              type: 'textarea',
              admin: { description: 'Any other company profiles (Crunchbase, Clutch, G2, Wikipedia…), one address per line.' },
            },
          ],
        },
        {
          label: 'Schema',
          description: 'Structured data (JSON-LD) for search engines. Paste the code as it comes, with or without the <script> tags; several blocks are fine. Each page also has its own Schema box in its SEO settings.',
          fields: [
            {
              name: 'autoSchema',
              label: 'Add Organization and WebSite schema automatically',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Like Yoast: the company (site name, logo, social profiles) and the website with its search box, on every page. The Organization part is left out when your own code below has an Organization.',
              },
            },
            {
              name: 'siteSchema',
              label: 'Site-wide schema code',
              type: 'code',
              validate: validateSchemaCode,
              admin: {
                language: 'json',
                description: 'Added to every page of the website, e.g. your Organization schema with address, contact points and founders. Placeholders are not filled in here: use "More schemas" below for page-specific values.',
              },
            },
            {
              name: 'schemaRules',
              label: 'More schemas',
              labels: { singular: 'Schema', plural: 'Schemas' },
              type: 'array',
              admin: {
                initCollapsed: true,
                components: { RowLabel: '/components/admin/SchemaRuleLabel#SchemaRuleLabel' },
                description:
                  'Schemas for some pages only, e.g. a Service schema on every service page and a different one on blog posts. Choose content types, page addresses, or both. Placeholders fill in each page’s own values: {{title}}, {{url}}, {{description}}, {{image}}, {{site_name}}, {{site_url}}, {{date_published}}, {{date_modified}}, {{author}} (write them inside quotes).',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', label: 'Name', type: 'text', required: true, admin: { width: '60%', placeholder: 'e.g. Service pages – Service schema' } },
                    { name: 'active', label: 'Switched on', type: 'checkbox', defaultValue: true, admin: { width: '40%', style: { alignSelf: 'flex-end' } } },
                  ],
                },
                {
                  name: 'contentTypes',
                  label: 'Content types',
                  type: 'select',
                  hasMany: true,
                  options: SCHEMA_CONTENT_TYPES,
                  admin: { description: 'Empty: any type (then use the page addresses below).' },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'includePaths',
                      label: 'Only these addresses',
                      type: 'textarea',
                      admin: { width: '50%', placeholder: '/services/*\n/product/flip/', description: 'One per line; * = anything, e.g. /services/* for every service page. Empty: no address limit.' },
                    },
                    {
                      name: 'excludePaths',
                      label: 'Except these addresses',
                      type: 'textarea',
                      admin: { width: '50%', placeholder: '/services/', description: 'One per line. These pages never get this schema.' },
                    },
                  ],
                },
                {
                  name: 'code',
                  label: 'Schema code',
                  type: 'code',
                  required: true,
                  validate: validateSchemaCode,
                  admin: { language: 'json' },
                },
              ],
            },
          ],
        },
        {
          label: 'Robots.txt',
          description:
            'The rules served at /robots.txt: which crawlers may visit which addresses. {{sitemap}} becomes the sitemap address. Empty the box and save to go back to the default rules. When Settings → General → "Discourage search engines" is ticked, the whole site is blocked instead.',
          fields: [
            {
              name: 'robotsTxt',
              label: 'robots.txt',
              type: 'code',
              validate: validateRobotsTxt,
              // Not edited yet (or emptied): the editor shows the rules the site serves.
              hooks: { afterRead: [({ value }: { value?: unknown }) => (typeof value === 'string' && value.trim() ? value : DEFAULT_ROBOTS_TXT)] },
              admin: {
                language: 'plaintext',
                editorOptions: { lineNumbers: 'on', wordWrap: 'on' },
                description: 'Open /robots.txt on the website to see the result after saving.',
              },
            },
          ],
        },
        {
          label: 'llms.txt',
          description:
            'A plain-text guide to the website for AI assistants (ChatGPT, Claude, Perplexity…), served at /llms.txt: what the company does and links to the key pages, in Markdown. Empty the box and save to go back to the starting text.',
          fields: [
            {
              name: 'llmsTxt',
              label: 'llms.txt',
              type: 'code',
              // Not edited yet (or emptied): the editor shows the text the site serves.
              hooks: { afterRead: [({ value }: { value?: unknown }) => (typeof value === 'string' && value.trim() ? value : DEFAULT_LLMS_TXT)] },
              admin: {
                language: 'markdown',
                editorOptions: { lineNumbers: 'on', wordWrap: 'on' },
                description: 'Open /llms.txt on the website to see the result after saving.',
              },
            },
          ],
        },
        {
          label: 'Webmaster Tools',
          description: 'Verification codes from search engines and other services. Paste the code, or the whole <meta> tag (only the code is kept).',
          // Hidden for now (not needed before go-live, 9 Dec 2026). The values are kept and still
          // added to the website (Pinterest's default keeps kanerika.com verified); delete this line to show the tab again.
          admin: { condition: () => false },
          fields: [
            {
              type: 'row',
              fields: [
                verification('googleVerification', 'Google Search Console', 'google-site-verification'),
                verification('bingVerification', 'Bing Webmaster Tools', 'msvalidate.01'),
              ],
            },
            {
              type: 'row',
              fields: [
                verification('pinterestVerification', 'Pinterest', 'p:domain_verify (kanerika.com uses this one)', PINTEREST_VERIFY_DEFAULT),
                verification('yandexVerification', 'Yandex', 'yandex-verification'),
              ],
            },
            {
              type: 'row',
              fields: [verification('baiduVerification', 'Baidu', 'baidu-site-verification'), verification('facebookVerification', 'Facebook domain', 'facebook-domain-verification')],
            },
          ],
        },
      ],
    },
    {
      name: 'noindexSite',
      label: 'Discourage search engines from indexing this site',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        // Moved to Settings > General ("Search engine visibility"), where WordPress has it.
        hidden: true,
        description: 'Like WordPress’s "Search engine visibility": every page gets noindex, nofollow. Use on a test or staging site only.',
      },
    },
  ],
}
