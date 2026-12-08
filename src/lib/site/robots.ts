/**
 * robots.txt as edited in Plugins → SEO Settings → Robots.txt. Until it is edited there, the site
 * serves DEFAULT_ROBOTS_TXT: kanerika.com's own file (WordPress, Dec 2026) with the new site's
 * system folders (/admin/, /api/, /next/) added. {{sitemap}} becomes the sitemap's full address.
 */

export const DEFAULT_ROBOTS_TXT = `# -----------------------------------------------
# GENERAL CRAWLERS
# -----------------------------------------------

User-agent: *

# CMS and system folders (new site)
Disallow: /admin/
Disallow: /api/
Disallow: /next/

# WordPress admin/system (old addresses)
Disallow: /wp-admin/
Disallow: /wp-admin/admin-ajax.php?action=send_
Disallow: /wp-login.php
Disallow: /xmlrpc.php
Disallow: /wp-includes/
Allow: /wp-includes/css/
Allow: /wp-includes/js/

Disallow: /*?country=
Disallow: /*?state=
Disallow: /*?city=

# Trackbacks / comment pages
Disallow: /trackback/
Disallow: /*/trackback/

# Unlisted content
Disallow: /unlisted-blogs/

# Server/system
Disallow: /cgi-bin/

# Cloudflare email protection link and server folders (GSC fix Nov 19 2026)
Disallow: /cdn-cgi/l/email-protection
Disallow: /wp-content/plugins/elementor/assets/css/$
Disallow: /wp-content/uploads/fonts/$
Disallow: /wp-content/uploads/elementor/css/$

# Complianz cookie-banner template path, not a real file (GSC fix Nov 26 2026)
Disallow: /wp-content/uploads/complianz/css/banner-*banner_id

# Junk URL patterns: internal search, feeds, embeds, date archives, plugin/system files (GSC cleanup Nov 26 2026)
Disallow: /?s=
Disallow: /*?s=
Disallow: /*&s=
Disallow: /search/
Disallow: /feed/
Disallow: /*/feed/
Disallow: /*/embed/
Disallow: /*?replytocom=
Disallow: /2023/
Disallow: /2024/
Disallow: /2025/
Disallow: /2026/
Disallow: /2027/
Disallow: /wp-content/plugins/litespeed-cache/guest.vary.php
Disallow: /cdn-cgi/challenge-platform/

# -----------------------------------------------
# AI SEARCH BOTS
# -----------------------------------------------

User-agent: GPTBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: anthropic-ai
User-agent: CCBot
User-agent: Google-Extended
User-agent: PerplexityBot
User-agent: pplbot
User-agent: Amazonbot
User-agent: Applebot
User-agent: Applebot-Extended
User-agent: meta-externalagent
User-agent: Diffbot
User-agent: OmgiliBot
User-agent: cohere-ai

Disallow: /admin/
Disallow: /api/
Disallow: /next/
Disallow: /wp-admin/
Allow: /wp-admin/admin-ajax.php
Disallow: /wp-admin/admin-ajax.php?action=send_
Disallow: /wp-login.php
Disallow: /xmlrpc.php
Disallow: /wp-includes/
Allow: /wp-includes/css/
Allow: /wp-includes/js/

Disallow: /*?country=
Disallow: /*?state=
Disallow: /*?city=

Disallow: /trackback/
Disallow: /*/trackback/

Disallow: /unlisted-blogs/
Disallow: /cgi-bin/

# -----------------------------------------------
# SCRAPERS / NON-SEARCH CRAWLERS
# -----------------------------------------------

User-agent: Bytespider
User-agent: AhrefsBot
User-agent: MJ12bot
User-agent: DotBot
User-agent: BLEXBot
User-agent: PetalBot
User-agent: CloudflareBrowserRenderingCrawler
User-agent: SeekportBot
User-agent: Turnitin

Disallow: /

# -----------------------------------------------
# SITEMAP
# -----------------------------------------------

Sitemap: {{sitemap}}
`

/** Lines robots.txt understands: "Field: value", comments and blank lines. */
const LINE = /^(#.*|\s*|[A-Za-z][A-Za-z-]*\s*:.*)$/

/** Payload validate: points at the first line that is not a robots.txt rule. */
export const validateRobotsTxt = (value: unknown): string | true => {
  if (typeof value !== 'string') return true
  const lines = value.split(/\r?\n/)
  const bad = lines.findIndex((l) => !LINE.test(l.trim()))
  if (bad >= 0) return `Line ${bad + 1} is not a robots.txt rule ("${lines[bad].trim().slice(0, 60)}"). Rules look like "Disallow: /path/"; notes start with #.`
  return true
}

/** The file served at /robots.txt: the edited text (or the default), {{sitemap}} filled in. */
export function robotsBody(text: string | null | undefined, sitemapUrl: string): string {
  let body = (text?.trim() ? text : DEFAULT_ROBOTS_TXT).replace(/\r\n/g, '\n').replace(/\{\{\s*sitemap\s*\}\}/g, sitemapUrl)
  if (!/^\s*sitemap\s*:/im.test(body)) body = `${body.trimEnd()}\n\nSitemap: ${sitemapUrl}`
  return `${body.trimEnd()}\n`
}
