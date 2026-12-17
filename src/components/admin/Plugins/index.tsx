import type { AdminViewServerProps, CollectionSlug } from 'payload'

import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

import './index.scss'

type PluginLink = { label: string; href: string; count?: number | null }
type PluginInfo = {
  name: string
  packageName: string
  description: string
  active: boolean
  /** Where editors use or change it. */
  links: PluginLink[]
  /** One-line "how to use". */
  howTo: string
}

/**
 * Payload Plugins (/admin/plugins): like WordPress's Plugins screen. Lists Payload's
 * plugins in this CMS, what each does, and links to every screen where it is set up or used.
 * Plugins are installed in code (src/plugins, payload.config.ts); their settings live in the CMS.
 */
export async function PluginsView(props: AdminViewServerProps) {
  const { initPageResult, params, searchParams } = props
  const { req, permissions, locale, visibleEntities } = initPageResult
  const { payload } = req
  // The configured admin route (payload.config.ts routes.admin), not a fixed "/admin".
  const adminURL = (path: `/${string}`) => formatAdminURL({ adminRoute: payload.config.routes.admin, path })

  const canRead = (slug: string) => Boolean((permissions?.collections as Record<string, { read?: boolean }> | undefined)?.[slug]?.read)
  const count = async (slug: string) => {
    if (!canRead(slug)) return null
    try {
      return (await payload.count({ collection: slug as CollectionSlug, req, overrideAccess: false })).totalDocs
    } catch {
      return null
    }
  }
  const [forms, entries, redirects, exportsN, importsN, ytFeeds, podcasts] = await Promise.all([
    count('forms'),
    count('form-entries'),
    count('redirects'),
    count('exports'),
    count('imports'),
    count('youtube-feeds'),
    count('podcast-feeds'),
  ])
  const col = (slug: string, label: string, n?: number | null): PluginLink | null =>
    canRead(slug) ? { label, href: adminURL(`/collections/${slug}`), count: n } : null
  const keep = (l: (PluginLink | null)[]) => l.filter((x): x is PluginLink => Boolean(x))

  const plugins: PluginInfo[] = [
    {
      name: 'SEO',
      packageName: '@payloadcms/plugin-seo',
      description:
        'Yoast-style SEO box under every post, page, case study, resource and webinar: meta title, description, share image, focus keyphrase, canonical URL, noindex / nofollow and Open Graph.',
      active: true,
      links: [{ label: 'Payload SEO (site-wide defaults)', href: adminURL('/globals/seo-settings') }],
      howTo: 'Open any post or page and fill in the SEO box below the editor. Site name, separator and default image are set in Tools → Payload SEO.',
    },
    {
      name: 'Redirects',
      packageName: '@payloadcms/plugin-redirects',
      description: 'Send an old URL to a new page or address with a 301 (permanent) or 302 (temporary) redirect. The website applies them on every request.',
      active: true,
      links: keep([col('redirects', 'Redirects', redirects)]),
      howTo: 'Add a redirect: "Old URL" is the old address (e.g. /old-page/), "New URL" is a page from the CMS or a custom URL. Tick Regex to match many old URLs with one pattern.',
    },
    {
      name: 'Form Builder',
      packageName: '@payloadcms/plugin-form-builder',
      description:
        'Build forms in the CMS (text, email, number, select, radio, checkbox, date, country, state and message fields), with a confirmation message or redirect and notification emails.',
      active: true,
      links: keep([col('forms', 'All Forms', forms), col('form-entries', 'Submissions', entries)]),
      howTo:
        'In Payload Form, create a form, then add the "Form" block (Widgets) to a post or page and choose it. Answers of every form on the site (also Get Started, Newsletter, downloads and webinars) appear in Payload Form → Submissions.',
    },
    {
      name: 'Import / Export',
      packageName: '@payloadcms/plugin-import-export',
      description: 'Export posts, pages, case studies, resources, webinars, taxonomies, redirects, forms, submissions, media details, reuse templates, containers and custom code to CSV or JSON, and import them back. Users are not exported (their records hold password data).',
      active: true,
      links: keep([col('exports', 'Export history', exportsN), col('imports', 'Import history', importsN)]),
      howTo: 'Open a list (e.g. All Posts) and use the Export or Import button at the top. Choose the fields, filters and format.',
    },
    {
      name: 'YouTube Feeds',
      packageName: 'Kanerika (built in, replaces Smash Balloon Feeds for YouTube)',
      description:
        'Show a YouTube playlist or channel as a grid, carousel, list or gallery of videos that play in a popup, with Load More and a Subscribe button. Videos refresh on their own.',
      active: true,
      links: keep([col('youtube-feeds', 'YouTube Feeds', ytFeeds)]),
      howTo: process.env.YOUTUBE_API_KEY
        ? 'Add a feed (paste the playlist or channel link), then put it on a page or post with the "YouTube Feed" block or its shortcode.'
        : 'Add a feed (paste the playlist or channel link), then put it on a page or post with the "YouTube Feed" block or its shortcode. Without a YouTube API key (YOUTUBE_API_KEY in Vercel) a feed shows the 15 newest videos.',
    },
    {
      name: 'Podcast Episodes',
      packageName: 'Kanerika (built in, replaces the Spotify players added by hand)',
      description:
        'Show every episode of a podcast (The Digital Shift) as a grid of cards that play on the page, newest first, with Load More. Read from the podcast’s RSS feed, so new episodes appear on their own. No account or key needed.',
      active: true,
      links: keep([col('podcast-feeds', 'Podcast Episodes', podcasts)]),
      howTo: 'Add a podcast (paste its RSS feed link), then put it on a page or post with the "Podcast Episodes" block or its shortcode [podcast-feed id=…].',
    },
    {
      name: 'Vercel Blob Storage',
      packageName: '@payloadcms/storage-vercel-blob',
      description: 'Stores uploaded media (and export / import files) on Vercel Blob on the live site; on a local copy they stay in the media folder.',
      active: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      links: keep([col('media', 'Media Library')]),
      howTo: 'Nothing to set up in the CMS: uploads go to Blob automatically on the live site.',
    },
  ]

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={visibleEntities}
    >
      <Gutter className="kc-plugins">
        <h1 className="kc-plugins__title">Installed Plugins</h1>
        <p className="kc-plugins__intro">
          Payload’s official plugins used by this site. Each plugin’s settings and content are edited in the CMS (links below); adding or
          removing a plugin is a code change.
        </p>
        <table className="kc-plugins__table">
          <thead>
            <tr>
              <th>Plugin</th>
              <th>Description</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {plugins.map((p) => (
              <tr className={p.active ? 'is-active' : 'is-inactive'} key={p.name}>
                <td className="kc-plugins__name">
                  <strong>{p.name}</strong>
                  <span className={`kc-plugins__status kc-plugins__status--${p.active ? 'on' : 'off'}`}>{p.active ? 'Active' : 'Inactive here'}</span>
                  <code>{p.packageName}</code>
                </td>
                <td>
                  <p>{p.description}</p>
                  <p className="kc-plugins__how">{p.howTo}</p>
                </td>
                <td>
                  <ul className="kc-plugins__links">
                    {p.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href}>{l.label}</Link>
                        {typeof l.count === 'number' ? <span className="kc-plugins__count">{l.count}</span> : null}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Gutter>
    </DefaultTemplate>
  )
}
