# Kanerika CMS

The new content platform for **kanerika.com**: a WordPress-style CMS built on **Payload 3**, with the public website rendered by the same **Next.js 16** app. Content is migrated from the current WordPress site with read-only scripts, and every URL keeps its WordPress permalink so SEO is not affected.

| | |
| --- | --- |
| CMS | Payload 3.94 (admin at `/admin`, REST + GraphQL API at `/api`) |
| Website | Next.js 16 App Router, React 19 |
| Database | PostgreSQL 17 (`@payloadcms/db-postgres`) |
| Editor | Lexical rich text with a custom block library |
| Node | 22.23.5 or newer |
| Package manager | npm |

> **Where to edit what:** the interactive guide at <https://claude.ai/artifact/QeyD8eh7KbEQaGvNEKs5YB> maps every part of the site and admin to its file.

---

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env        # then set DATABASE_URL and PAYLOAD_SECRET

# 3. Run
npm run dev                 # http://localhost:3000 (site) and /admin (CMS)
```

Postgres must be running, either locally or with Docker (`docker compose up`, see [docker-compose.yml](docker-compose.yml)).

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string |
| `PAYLOAD_SECRET` | yes | Secret used to sign sessions |
| `NEXT_PUBLIC_SERVER_URL` | yes | Public URL of this app |
| `NEXT_PUBLIC_SITE_URL`, `SITE_URL` | yes | Website URL used in links, share buttons and SEO tags |
| `CRON_SECRET` | no | Protects scheduled-job endpoints |
| `PAYLOAD_JOBS_AUTORUN` | no | Runs scheduled publishing in this process |
| `LOGIN_GATE_DISABLED` | no | `true` turns off the hidden login URL (local debugging only) |

WordPress credentials for the import scripts live in `wp-exports/mcp.json`, which is git-ignored. Never commit `.env` or that file.

---

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start site and admin in development |
| `npm run devsafe` | Clear `.next` and start dev |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run generate:types` | After changing collections, fields or globals: regenerates `src/payload-types.ts` |
| `npm run generate:importmap` | After adding a custom admin component: regenerates `importMap.js` |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check only |
| `npm test` | Integration (Vitest) and end-to-end (Playwright) tests |

**Migration and template scripts** (see [WordPress migration](#wordpress-migration)):

| Command | What it does |
| --- | --- |
| `npm run wp:dry-run` | Reads kanerika.com (GET only) into `wp-exports/cache/` and writes a report. Changes nothing. |
| `npm run wp:categories` | Imports categories from the snapshot |
| `npm run templates:seed` | Imports the site header and footer into Reuse Templates |
| `npm run templates:seed-listing` / `templates:seed-listings` | Imports the blog listing page / all category listing pages |
| `npx tsx scripts/reuse-templates/seed-single-pages.ts` | Imports the single-post page templates (Blog, Infographic, Whitepaper) |
| `npx tsx scripts/wp-import/import-sample-posts.ts` | Imports a sample of posts, with only the media they use |

---

## What's built

### Admin (WordPress-style)

- **Dashboard** with draggable boxes (At a Glance, Site Health, SEO Overview…) and Screen Options.
- **List pages** like WordPress: columns, filters, search, bulk and row actions, Trash with Undo.
- **Top admin bar and sidebar menu** with WordPress-style sections, a profile menu and admin colour schemes.
- **Media Library**:
  - grid/list view, filters, drag-and-drop upload, Attachment details;
  - a **Select or Upload Media** popup used when picking or replacing an image: it highlights the current image, shows its details, and has *Copy URL*, editable alt text and title, and a Select button.
- **Post editor**:
  - full-screen, with a **Back** button to the list; the side menu closes while editing and reopens on exit;
  - the title wraps over several lines;
  - the local **Inter** font;
  - collapsible, Gutenberg-style **Meta Boxes**, which scroll into view when opened;
  - category-based fields, like ACF location rules: for example, the Infographic PDF and preview image only appear for the Infographics category.
- **Block library sidebar** (the `+` button), like the Gutenberg inserter:
  - add blocks by searching, clicking, using the keyboard, or dragging them into place;
  - Undo/Redo treats each insert as one step.
  - Blocks: Paragraph, Image, FAQ (with FAQPage JSON-LD), Callout (coloured TL;DR box), CTA card, and **Reusable block**.
- **Reuse Templates**: edit once, every page updates.
  - Header, footer and listing pages;
  - single-post page templates (Blog, Infographic, Whitepaper), assigned by category;
  - reusable content blocks (a shared CTA, for example).
- **Settings**: General (site title, timezone, hidden login URL), Permalinks (`/%category%/%postname%/`), Media upload limits, Redirects, SEO fields on every document.
- **Roles**: Administrator, Editor, Author, SEO Team.

### Website

- Pages rendered from CMS content at the **same URLs as WordPress**.
- Header with mega menu (Home is hidden on the home page) and footer, both from Reuse Templates.
- Listing pages with filters, and blog cards with author name and photo (a default avatar when there is none).
- **Blog post page** (matched to the live template):
  - breadcrumbs and a sticky table of contents that highlights the section you're reading;
  - share links, reading time, banner and content;
  - FAQ, Authored by / Reviewed by, related resources carousel, contact form.
- **Infographic** and **Whitepaper** pages with gated downloads:
  - work-email form; the PDF opens in a new tab;
  - the preview image is blurred and right-click/inspect is disabled for visitors.
- One merged **FAQPage JSON-LD** per page; SEO meta, canonical and Open Graph tags from the SEO tab.
- Draft preview, Live Preview in the admin, and a front-end admin bar for logged-in users.

---

## Project structure

```
src/
├── access/                 Roles and permission rules
├── app/
│   ├── (frontend)/         Public website
│   │   ├── [...segments]/  Every URL → finds the document and its template
│   │   ├── next/           Internal routes: preview, form submit, admin bar, quick edit
│   │   ├── search/         Site search
│   │   ├── layout.tsx      Site shell (header, footer, fonts)
│   │   ├── page.tsx        Home page
│   │   └── styles.css      Website CSS and colour tokens
│   └── (payload)/          Payload admin + API routes, custom.scss (global admin CSS)
├── blocks/                 Block library: registry.ts + one folder per block (faq, callout, cta, reusable)
├── collections/            Content types
│   ├── createContentType.ts  Shared builder (drafts, autosave, trash, preview, editor layout)
│   ├── Posts.ts · Pages.ts · CaseStudies.ts · Webinars.ts · Resources.ts
│   ├── ReuseTemplates.ts   Header, footer, listing, single-page and reusable-block templates
│   ├── taxonomies.ts       Categories, Tags, Domains, Industries, Services, Webinar Status
│   └── Media.ts · Users.ts · FormSubmissions.ts
├── components/
│   ├── admin/              Custom admin UI (Dashboard, ListView, MediaLibrary, Nav, AdminBar,
│   │                       EditorChrome, MetaBoxes, CanvasTitle, …)
│   └── site/               Website components
│       └── templates/      Page layouts; single/ = Blog, Infographic, Whitepaper post pages
├── fields/                 Shared field definitions
├── globals/                Settings screens (General, Permalinks, Media)
├── lexical/                Editor config (editor.ts) and the block inserter (blockInserter/)
├── lib/
│   ├── admin/              Location rules, colour schemes, upload limits, scheduling
│   └── site/               Data fetching, URL resolution, permalinks, SEO metadata
├── payload.config.ts       Main config: collections, globals, plugins, admin components
├── payload-types.ts        Generated — do not edit
└── proxy.ts                Request filter (hidden login URL)

scripts/
├── wp-import/              Read-only WordPress import (dry run, categories, sample posts)
└── reuse-templates/        Seed Reuse Templates from the live site's Elementor templates

wp-exports/
├── acf-export-*.json       ACF field groups (source of truth for custom fields)
└── elementor-templates/    Elementor templates used to rebuild page layouts
                            (cache/, import-log/ and mcp.json are git-ignored)

public/brand/               Logos, favicons, default avatar
tests/                      Vitest (int) and Playwright (e2e) tests
```

---

## WordPress migration

The rules every import follows:

1. **WordPress is read-only.** Scripts only send GET requests; nothing on WordPress is changed.
2. **URLs never change.** Each document keeps its WordPress permalink, read from the post's `link` field.
3. **Only used media is imported.** Files referenced by imported content are downloaded, not the whole library.
4. **Run in stages.** Dry run first, then each import stage after review.

Details of the discovery (content types, counts, taxonomies, ACF fields) are in [MIGRATION_NOTES.md](MIGRATION_NOTES.md).

---

## Common changes

| To change… | Edit |
| --- | --- |
| Header / footer links | Admin › Reuse Templates (no code) |
| Text and labels on a post page template | Admin › Reuse Templates › e.g. *Blog Post Page* |
| Fields on posts | `src/collections/Posts.ts`, then `npm run generate:types` |
| Add a block to the editor | Add an entry in `src/blocks/registry.ts` with its component |
| Blog post page layout | `src/components/site/templates/single/BlogPost.tsx` + `blog-post.css` |
| Website colours | `:root` tokens in `src/app/(frontend)/styles.css` |
| Admin sidebar menu | `src/components/admin/Nav/menu.ts` |
| URL structure | Admin › Settings › Permalinks |

---

## Deployment notes

- Set every required environment variable on the host.
- Uploaded media is stored on local disk (`/media`, git-ignored). On Vercel or other serverless hosts, add a cloud storage adapter (for example `@payloadcms/storage-vercel-blob`) before importing media.
- The [Dockerfile](Dockerfile) needs `output: 'standalone'` in `next.config.ts`.
