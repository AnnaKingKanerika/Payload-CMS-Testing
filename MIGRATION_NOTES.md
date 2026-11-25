# Migration notes

## Phase 0 discovery (public WordPress REST API, 2026-11-18)

Read-only GET requests to https://kanerika.com/wp-json/. No credentials used.

### Content types (published counts from the public API)

| WP type | REST base | Published | Taxonomies |
| --- | --- | --- | --- |
| post | posts | 1,392 | category, post_tag, domains_tag, industries_tag, services_tag |
| page | pages | 227 | none |
| case-study | case-study | 138 | category, post_tag, domains_tag, industries_tag, services_tag |
| checklist | checklist | 19 | category, post_tag, domains_tag, industries_tag, services_tag |
| datasheet-page | datasheet-page | 52 | category |
| knowledge-hub | knowledge-hub | 4 | category |
| webinars | webinars | 39 | category, post_tag, domains_tag, industries_tag, services_tag, webinar-status |
| attachment | media | 19,409 | none |

Drafts are not visible without a login. The prompt's counts including drafts: posts 1,456, pages 236, case studies 156, data sheets 60, webinars 48.

### Taxonomies

| Taxonomy | Terms |
| --- | --- |
| categories | 17 |
| tags | 3,108 |
| domains_tag | 4 |
| industries_tag | 10 |
| services_tag | 16 |
| webinar-status | 7 |

### What the public API exposes

- Yoast: yoast_head_json on every type (title, description, robots, canonical, og_*, twitter_*, schema), plus yoast_seo_title, yoast_meta_desc, yoast_focuskw.
- ACF exposed publicly: posts (faq_toggle_button, faq_data_v1, faq_shortcode_v2, post_date_standard, read_time, youtube_video_link, reviewed_by), case-study (read_time only), datasheet-page (datasheet_download_link).
- Not exposed: the 35 case-study fields, the 13 webinar fields, page FAQ / local service / video fields, infographic fields, checklist_download_link, users' team_name and Author Details. These need authenticated access (kanerika/v1/postmeta/{id} returns 401 without a login).
- Users: 401 without a login.
- Redirects: the Redirection plugin's export endpoints (redirection/v1/export/...) need a login.
- Sitemap: https://kanerika.com/sitemap_index.xml is public.
- Other namespaces present: jwt-auth/v1, mcp, tnp/newsletter, bit-integrations, complianz/v1, wp-mail-smtp/v1, wordfence.

### Blockers

1. WordPress read access: needed for drafts, users, hidden ACF fields, ACF field group definitions and redirects.
2. Location of the kanerika-web-mock repo (Phase 0 step 1).
3. Node is 22.19.0; Payload 3.94 requires 22.23.5 or newer.
4. 19,409 media files: storage must be decided before the media import (Vercel Blob in the prompt).

## Phase 1 structure (built 2026-11-18, testing scope)

Source: wp-exports/acf-export-2026-11-18.json (18 field groups, 5 post types, 4 taxonomies).

| WordPress | Payload collection | Admin tabs (ACF groups) |
| --- | --- | --- |
| post | posts | Content · Post Details · FAQ · Downloads · SEO |
| page | pages | Content · FAQ · Local Service Page · Videos · SEO (parent, path, order, template in sidebar) |
| case-study | case-studies | Content · Banner · Overview · Challenges & Solutions · Technological Arsenal · Business Impact · Why Kanerika · Testimonial · SEO |
| checklist | checklists | Content · Checklist · SEO |
| datasheet-page | data-sheets | Content · Datasheet · SEO |
| knowledge-hub | pillar-pages | Content · SEO |
| webinars | webinars | Content · Webinar Details · SEO |
| category, post_tag, domains_tag, industries_tag, services_tag, webinar-status | categories, tags, domains, industries, services, webinar-statuses | name, slug, description, parent |
| attachment | media | alt (required for images only), caption |
| users | users | name, role, Team Name, Author Details |
| Yoast SEO | plugin-seo "SEO" tab | title, description, image, focus keyphrase, canonical, noindex/nofollow, OG title/description, schema type |
| Redirection / Yoast redirects | plugin-redirects (redirects) | 301 / 302 |

Every content type has drafts with autosave, slug, published date, featured image and wpId.

### Deliberate differences

- ACF names with "&" (challenges_&_solutions_*) are stored as challenges_and_solutions_*.
- ACF field groups that WordPress shows only for some categories or parent pages are always shown, in their own tab, with the condition noted in the tab description.
- "Solution Videos" (inactive in WordPress) is not rebuilt.
- Elementor page layouts are not rebuilt: pages have a rich text body only.
- Not built (out of testing scope): scheduled publishing, form builder, newsletter, 2FA, API keys, migration script.

### Website frontend and preview

- `src/app/(frontend)` renders the public site with kanerika.com's header, footer, colours and Schibsted Grotesk.
- URLs come from Settings > Permalinks (global `permalinks`, rules in `src/lib/site/permalinks.ts`), as in WordPress: post structure
  (default `/%category%/%postname%/`, nested categories give `parent/child`), category base (`resources`), tag base (`tag`),
  and the base of each content type (`/case-studies/`, `/events-and-webinars/`, ...). Changes apply on the next page load; old URLs
  are not redirected automatically. Category and tag archives: `/resources/{category}/page/2/`. Redirect rules apply last.
- "Preview" button and Live Preview on every content type: `/next/preview` (logged-in users only) turns on draft mode; autosave refreshes the preview.
- Home page: a page with path `/home/` if one exists, otherwise the latest posts, case studies and webinars.
- Category and tag archives are built; other listing pages, forms and Elementor layouts are not built yet.
