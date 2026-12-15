/**
 * The CSS of one migrated page: the same stylesheets kanerika.com loads for it (theme reset, Elementor
 * base and widget CSS, the style kit, custom fonts, the site's Additional CSS, the page's own CSS),
 * in the same order, then
 *  - scoped: rules for html / body / :root and bare tag selectors apply inside the page content
 *    wrapper (.kc-el) only, so they never touch the site's header, footer or admin bar;
 *  - purged: only rules whose classes, ids and tags occur in the page's markup are kept (plus the
 *    states scripts add: swiper / active / open…), with the @font-face and @keyframes they use;
 *  - minified.
 * Output is stored on the page and inlined, so the page needs no other stylesheet.
 */
import postcss, { type AtRule, type Root, type Rule } from 'postcss'

import { cssFile, inlineStyles } from './live'

/** Stylesheets that have nothing to do with page content. */
const SKIP_CSS = [/complianz/, /cookieblocker/, /newsletter/, /voice-input/, /youtube-feed/, /sb-youtube/, /mega-menu/, /search-form/, /sticky/, /popup/]
const SKIP_INLINE = new Set(['wp-img-auto-sizes-contain-inline-css', 'wp-emoji-styles-inline-css', 'voice-input-styles'])

/** Classes added by scripts / interaction (not in the saved markup) that must survive purging. */
const SAFELIST = [
  /^swiper/, /^e-n-/, /^e-active/, /active$/, /^is-/, /open/, /^e-collapsed/, /^elementor-active/, /^elementor-tab/,
  /^e-con/, /^e-flex/, /^e-grid/, /^animated/, /^elementor-animation/, /^fadeIn/, /^slideIn/, /^e-lottie/, /^kc-/,
  // Built by the FAQ pagination (ElementorInteractions faqPages).
  /^accordion-pag/,
  // The Zoho Recruit job list (careers) is built by Zoho's embed_jobs.js after load, so its classes are never in
  // the saved markup; without these the site's Additional CSS for it is purged.
  /^rec[-_]/, /^embed_jobs/, /^zrsite_/,
  // Form replies, added by ElementorInteractions form() after sending.
  /^elementor-message/,
]

/** Stylesheets and inline styles in the order they appear in the page's <head>/<body>. */
export async function pageSheets(page: string): Promise<{ source: string; css: string }[]> {
  // Only the page's own styles: <style>s and <link>s written inside scripts (a calculator's
  // printable report, HTML built by JavaScript) are text there, not styles of the page.
  const html = page.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  const inline = inlineStyles(html)
  let inlineIndex = 0
  const out: { source: string; css: string }[] = []
  for (const m of html.matchAll(/<link\b[^>]*>|<style([^>]*)>[\s\S]*?<\/style>/g)) {
    const tag = m[0]
    if (tag.startsWith('<link')) {
      if (!/rel=['"]stylesheet['"]/.test(tag)) continue
      const url = tag.match(/href=['"]([^'"]+)['"]/)?.[1]?.replace(/&#038;|&amp;/g, '&')
      const href = url?.replace(/\?ver=[^&]*$/, '')
      if (!url || !href || SKIP_CSS.some((re) => re.test(href))) continue
      // Fetched with its ?ver= (a page's own CSS is cached per version: re-read after an edit).
      out.push({ source: href, css: await cssFile(url) })
    } else {
      const s = inline[inlineIndex++]
      if (!s || SKIP_INLINE.has(s.id)) continue
      out.push({ source: `inline:${s.id || inlineIndex}`, css: s.css })
    }
  }
  return out
}

/**
 * Reads CSS as a browser does: a "}" with nothing open is ignored, braces left open are closed at
 * the end. (The site's Additional CSS has stray "}"s; browsers skip them, a parser does not.)
 */
export function balanceBraces(css: string): string {
  let out = ''
  let depth = 0
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2)
      const stop = end < 0 ? css.length : end + 2
      out += css.slice(i, stop)
      i = stop - 1
      continue
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1
      while (j < css.length && css[j] !== ch) j += css[j] === '\\' ? 2 : 1
      out += css.slice(i, j + 1)
      i = j
      continue
    }
    if (ch === '{') depth++
    if (ch === '}') {
      if (depth === 0) continue
      depth--
    }
    out += ch
  }
  return out + '}'.repeat(depth)
}

/**
 * Parses CSS the way a browser reads it: declarations Elementor left with a template placeholder
 * ("text-align:{{VALUE}}") are dropped, stray braces are fixed, and any other declaration the parser
 * cannot read is removed on its own (a browser ignores just that declaration), never the whole file.
 */
export function parseLikeABrowser(input: string, source: string): Root | null {
  let css = balanceBraces(input.replace(/[\w-]+\s*:[^;{}]*\{\{[^{}]*\}\}[^;{}]*;?/g, ''))
  for (let attempt = 0; attempt < 200; attempt++) {
    try {
      return postcss.parse(css)
    } catch (e) {
      const err = e as { line?: number; column?: number; reason?: string }
      if (!err.line) break
      // Offset of the error, then the declaration around it.
      const lines = css.split('\n')
      let offset = (err.column ?? 1) - 1
      for (let i = 0; i < err.line - 1; i++) offset += lines[i].length + 1
      const start = Math.max(css.lastIndexOf(';', offset), css.lastIndexOf('{', offset)) + 1
      const endSemi = css.indexOf(';', offset)
      const endBrace = css.indexOf('}', offset)
      const end = endSemi >= 0 && (endBrace < 0 || endSemi < endBrace) ? endSemi + 1 : endBrace >= 0 ? endBrace : css.length
      if (end <= start) break
      console.warn(`  CSS: dropped an unreadable declaration in ${source}: ${css.slice(start, end).trim().slice(0, 80)} (${err.reason})`)
      css = css.slice(0, start) + css.slice(end)
    }
  }
  return null
}

/**
 * Every class, id and tag name in a piece of HTML, and the classes its scripts add
 * (classList.add / toggle / replace): states like "aairoi-is-visible" that show a calculator's
 * results are not in the saved markup, but their rules must be kept.
 */
export function tokens(html: string) {
  const classes = new Set<string>()
  const ids = new Set<string>()
  const tags = new Set<string>(['html', 'body'])
  for (const m of html.matchAll(/\bclass=(["'])([^"']*)\1/g)) for (const c of m[2].split(/\s+/)) if (c) classes.add(c)
  for (const m of html.matchAll(/classList\.(?:add|toggle|replace)\(([^)]{1,200})\)/g)) for (const q of m[1].matchAll(/["']([A-Za-z_][\w-]*)["']/g)) classes.add(q[1])
  for (const m of html.matchAll(/\bid=(["'])([^"']*)\1/g)) ids.add(m[2])
  for (const m of html.matchAll(/<([a-z][a-z0-9-]*)/gi)) tags.add(m[1].toLowerCase())
  return { classes, ids, tags }
}

/** Removes functional pseudo-classes' arguments, pseudo-elements and attribute selectors for matching. */
const simplify = (sel: string) =>
  sel
    .replace(/::?[a-z-]+\((?:[^()]|\([^()]*\))*\)/gi, '')
    .replace(/::?[a-z-]+/gi, '')
    .replace(/\[[^\]]*\]/g, '')

export function selectorUsed(sel: string, t: ReturnType<typeof tokens>): boolean {
  const s = simplify(sel)
  for (const m of s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) {
    const c = m[1].replace(/\\/g, '')
    if (!t.classes.has(c) && !SAFELIST.some((re) => re.test(c))) return false
  }
  for (const m of s.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)) if (!t.ids.has(m[1])) return false
  for (const m of s.matchAll(/(?:^|[\s>+~(,])([a-z][a-z0-9]*)(?=[.#\s>+~:[)]|$)/gi)) {
    const tag = m[1].toLowerCase()
    if (!t.tags.has(tag) && !['from', 'to'].includes(tag)) return false
  }
  return true
}

/** Classes that sit on the page wrapper (copied from WordPress's <body>): selectors starting with them stay as they are. */
const isWrapperOrElementor = (first: string, wrapperClasses: Set<string>) =>
  [...first.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].some((m) => wrapperClasses.has(m[1]) || /^(elementor|e-|swiper|kc-)/.test(m[1]))

/**
 * body / html / :root → the wrapper; bare tag or utility selectors → inside the wrapper. The wrapper
 * is added with :where(), which weighs nothing, so every rule keeps its original specificity (a
 * scoped reset "h1" must still lose to ".elementor-heading-title", as on WordPress). Selectors that
 * start from a class the wrapper carries (".elementor-kit-6 …") or from Elementor's own classes
 * already match only the page content and stay as they are.
 */
export function scopeSelector(sel: string, wrapperClasses: Set<string>): string {
  const trimmed = sel.trim()
  const W = ':where(.kc-el)'
  const replaced = trimmed.replace(/^(?::root|html)(?=$|[\s.>#:[])/, W).replace(/(^|[\s>+~])body(?=$|[\s.>#:[])/g, `$1${W}`)
  if (replaced.startsWith(W)) return replaced.replace(`${W} ${W}`, W)
  const first = replaced.split(/[\s>+~]/)[0]
  if (isWrapperOrElementor(first, wrapperClasses)) return replaced
  return `${W} ${replaced}`
}

/**
 * The site's own element styles (src/app/(frontend)/styles.css: heading sizes and margins, link
 * colour, images as blocks…) must not change migrated content: inside the wrapper they are reverted
 * (same weight as those rules, placed after them; the page's own rules come later and win).
 */
const NEUTRALIZE = [
  ':where(.kc-el) h1,:where(.kc-el) h2,:where(.kc-el) h3,:where(.kc-el) h4,:where(.kc-el) h5,:where(.kc-el) h6{margin:revert;font-size:revert;line-height:revert;font-weight:revert;letter-spacing:normal;color:revert}',
  ':where(.kc-el) img{display:revert;max-width:revert;height:revert}',
  ':where(.kc-el) a{color:revert}',
  ':where(.kc-el){font-size:16px;line-height:normal;-webkit-font-smoothing:auto}',
].join('')

/** Build the page's CSS. `markup`: the page content HTML (live), used to purge. */
export async function buildPageCss(opts: { html: string; markup: string; wrapperClasses: string[] }): Promise<string> {
  return purgeSheets(await pageSheets(opts.html), opts.markup, opts.wrapperClasses, true)
}

export type Sheet = { source: string; css: string }

/** The Elementor style kit (body class elementor-kit-6): global colours, fonts, container width. Site-wide, so shared. */
export const KIT_IDS = [6]

/**
 * Where a stylesheet sits relative to the page's own CSS: "pre" (loaded before it: Elementor base,
 * widgets, style kit), "page" (the page's and its templates' post-<id>.css and loop styles) or
 * "post" (after it: the site's Additional CSS, custom fonts…). Keeping these three in this order
 * keeps the original cascade when the shared parts become cached files.
 */
export function segmentSheets(sheets: Sheet[], pageIds: number[], kitIds: number[] = KIT_IDS): { pre: Sheet[]; page: Sheet[]; post: Sheet[] } {
  const own = new Set(pageIds.map(String))
  const kits = new Set(kitIds.map(String))
  const idOf = (src: string) => src.match(/elementor\/css\/post-(\d+)\.css/)?.[1]
  const firstOwn = sheets.findIndex((s) => own.has(idOf(s.source) ?? ''))
  const out = { pre: [] as Sheet[], page: [] as Sheet[], post: [] as Sheet[] }
  sheets.forEach((s, i) => {
    const id = idOf(s.source)
    if ((id && own.has(id)) || /^inline:loop/.test(s.source)) out.page.push(s)
    else {
      // Other templates' CSS (header, footer, popups): their own elements are not page content, but
      // their custom CSS is not scoped to them and styles the whole page on kanerika.com (the
      // meeting popup sets form fields' padding on phones): that part is kept.
      let sheet = s
      if (id && !kits.has(id)) {
        const css = globalRulesOf(s.css, id)
        if (!css.trim()) return
        sheet = { source: s.source, css }
      }
      if (firstOwn < 0 || i < firstOwn) out.pre.push(sheet)
      else out.post.push(sheet)
    }
  })
  return out
}

/**
 * The rules of a template's stylesheet that are not about its own elements (".elementor-<id> …"):
 * its custom CSS, which on WordPress applies to every page that loads the template.
 */
function globalRulesOf(css: string, id: string): string {
  const root = parseLikeABrowser(css, `post-${id}.css`)
  if (!root) return ''
  const mine = new RegExp(`\\.elementor-${id}(?![\\w-])`)
  root.walkRules((rule: Rule) => {
    const parent = rule.parent as AtRule | undefined
    if (parent?.type === 'atrule' && /keyframes$/i.test(parent.name)) return
    const kept = rule.selectors.filter((sel) => !mine.test(sel))
    if (!kept.length) rule.remove()
    else rule.selectors = kept
  })
  let changed = true
  while (changed) {
    changed = false
    root.walkAtRules((at) => {
      if (at.nodes && at.nodes.length === 0) {
        at.remove()
        changed = true
      }
    })
  }
  return root.toString()
}

/** Inside a style rule (an @media nested in a rule, as CSS nesting allows). */
export function hasRuleAncestor(node: { parent?: unknown }): boolean {
  for (let p = node.parent as { type?: string; parent?: unknown } | undefined; p; p = p.parent as typeof p) if (p.type === 'rule') return true
  return false
}

/** Purge, scope and minify a list of stylesheets against some markup. */
export function purgeSheets(sheets: Sheet[], markup: string, wrapperClasses: string[], neutralize: boolean): string {
  const wrapper = new Set(wrapperClasses)
  const t = tokens(markup)
  for (const c of wrapper) t.classes.add(c)
  t.classes.add('kc-el')

  // Each stylesheet parsed on its own: one broken file (an unclosed brace) must not lose the others.
  const root: Root = postcss.root()
  for (const sheet of sheets) {
    const part = parseLikeABrowser(sheet.css, sheet.source)
    if (!part) {
      console.warn(`  CSS skipped (cannot be read): ${sheet.source}`)
      continue
    }
    root.append(part.nodes)
  }

  // 1. Purge rules by selector, scope what stays.
  root.walkRules((rule: Rule) => {
    const parent = rule.parent as AtRule | undefined
    if (parent?.type === 'atrule' && /keyframes$/i.test(parent.name)) return
    // Elementor's lazy backgrounds ("…:not(.e-lazyloaded) * { background-image: none }") wait for
    // its script to mark each section as scrolled into view; without it they would hide every
    // background (and gradient text) below the first sections. Backgrounds simply load.
    // A nested rule (CSS nesting: ".iconbox_list { & ul {…} }") is already inside its scoped parent;
    // prefixing it too made ".iconbox_list :where(.kc-el) ul", which matches nothing.
    const nested = rule.parent?.type === 'rule' || (parent?.type === 'atrule' && hasRuleAncestor(parent))
    const kept = rule.selectors.filter((s) => !/e-lazyloaded/.test(s) && (nested || selectorUsed(s, t))).map((s) => (nested ? s : scopeSelector(s, wrapper)))
    if (!kept.length) rule.remove()
    else rule.selectors = [...new Set(kept)]
  })
  root.walkComments((c) => {
    c.remove()
  })

  // 1b. Exact duplicate rules (two stylesheets carrying the same rule): the last copy stays, so the
  // cascade is unchanged.
  const lastOf = new Map<string, Rule>()
  const dupKey = (r: Rule) => {
    const ctx: string[] = []
    for (let p = r.parent; p && p.type === 'atrule'; p = p.parent) ctx.push(`@${(p as AtRule).name} ${(p as AtRule).params}`)
    return `${ctx.join('|')}|${r.selector}{${r.nodes.map((n) => n.toString()).join(';')}}`
  }
  root.walkRules((r: Rule) => {
    if ((r.parent as AtRule | undefined)?.type === 'atrule' && /keyframes$/i.test((r.parent as AtRule).name)) return
    const k = dupKey(r)
    const prev = lastOf.get(k)
    if (prev) prev.remove()
    lastOf.set(k, r)
  })

  // 2. Keyframes and font faces that nothing uses any more.
  const text = root.toString()
  root.walkAtRules(/keyframes$/i, (at) => {
    const name = at.params.trim().replace(/^['"]|['"]$/g, '')
    if (!new RegExp(`animation(-name)?\\s*:[^;]*\\b${name.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`).test(text)) at.remove()
  })
  const families = new Set<string>()
  root.walkDecls(/^font(-family)?$/, (d) => d.value.split(',').forEach((f) => families.add(f.trim().replace(/^['"]|['"]$/g, '').toLowerCase())))
  root.walkDecls(/^--/, (d) => d.value.split(',').forEach((f) => families.add(f.trim().replace(/^['"]|['"]$/g, '').toLowerCase())))
  root.walkAtRules('font-face', (at) => {
    let fam = ''
    at.walkDecls('font-family', (d) => {
      fam = d.value.replace(/^['"]|['"]$/g, '').toLowerCase()
    })
    if (fam && !families.has(fam)) at.remove()
  })

  // 3. Empty at-rules.
  let changed = true
  while (changed) {
    changed = false
    root.walkAtRules((at) => {
      if (at.nodes && at.nodes.length === 0) {
        at.remove()
        changed = true
      }
    })
  }

  // 4. Minify (whitespace only; values untouched).
  root.walk((n) => {
    n.raws.before = ''
    n.raws.after = ''
    if ('between' in n.raws) n.raws.between = n.type === 'decl' ? ':' : ''
    if (n.type === 'decl') n.raws.important = n.important ? '!important' : undefined
    if (n.type === 'rule' || n.type === 'atrule') (n.raws as { semicolon?: boolean }).semicolon = false
    if (n.type === 'atrule') n.raws.afterName = n.params ? ' ' : ''
  })
  return (neutralize ? NEUTRALIZE : '') + root.toString()
}

/** Typefaces the site already serves (next/font in src/app/(frontend)/layout.tsx): CSS variable per family. */
const SITE_FONTS: Record<string, string> = { 'schibsted grotesk': 'var(--font-sans)', 'space grotesk': 'var(--font-space)' }

/**
 * Makes a page's CSS independent of kanerika.com:
 *  - Schibsted / Space Grotesk: their @font-face rules go, the names point at the site's own fonts;
 *  - other fonts (Font Awesome…): woff2 / woff only, saved under public/elementor/fonts (`saveFont`);
 *  - images (section backgrounds): `toImageUrl` stores them (Media) and returns their new address.
 */
export async function localizeAssets(
  css: string,
  saveFont: (url: string) => Promise<string | null>,
  toImageUrl: (url: string) => Promise<string | null>,
): Promise<string> {
  // Site-relative addresses (the site's Additional CSS writes url('/wp-content/uploads/…')) are kanerika.com's.
  const root = postcss.parse(css.replace(/url\(\s*(['"]?)\/wp-content\//g, 'url($1https://kanerika.com/wp-content/'))
  root.walkAtRules('font-face', (at) => {
    let fam = ''
    at.walkDecls('font-family', (d) => {
      fam = d.value.replace(/^['"]|['"]$/g, '').toLowerCase()
    })
    if (SITE_FONTS[fam]) at.remove()
  })
  root.walkDecls((d) => {
    if (!/^(font|font-family|--)/.test(d.prop)) return
    d.value = d.value.replace(/(["']?)(Schibsted Grotesk|Space Grotesk)\1/gi, (_m, _q, name: string) => SITE_FONTS[name.toLowerCase()])
  })
  // Fonts: keep the woff2 / woff sources only.
  const fontJobs: Promise<void>[] = []
  root.walkAtRules('font-face', (at) => {
    at.walkDecls('src', (d) => {
      const parts = d.value.split(/,(?![^(]*\))/).map((p) => p.trim()).filter((p) => /\.woff2?\b/.test(p))
      if (!parts.length) return
      fontJobs.push(
        (async () => {
          const out: string[] = []
          for (const p of parts) {
            const url = p.match(/url\(\s*['"]?([^'")]+)/)?.[1]
            const local = url ? await saveFont(url.replace(/[?#].*$/, '')) : null
            if (local) out.push(`url(${local}) format("${/\.woff2/.test(p) ? 'woff2' : 'woff'}")`)
          }
          if (out.length) d.value = out.join(',')
          else at.remove()
        })(),
      )
    })
  })
  await Promise.all(fontJobs)
  // Images.
  const images = new Map<string, string | null>()
  root.walkDecls((d) => {
    for (const m of d.value.matchAll(/url\(\s*['"]?(https?:\/\/(?:www\.)?kanerika\.com\/[^'")\s]+)['"]?\s*\)/g)) if (!/\.(woff2?|ttf|eot|otf|svg#)/.test(m[1])) images.set(m[1], null)
  })
  for (const url of images.keys()) images.set(url, await toImageUrl(url))
  root.walkDecls((d) => {
    d.value = d.value.replace(/url\(\s*['"]?(https?:\/\/(?:www\.)?kanerika\.com\/[^'")\s]+)['"]?\s*\)/g, (m, url: string) => {
      const local = images.get(url)
      return local ? `url(${local})` : m
    })
  })
  return root.toString()
}

/** Custom properties read anywhere (var(--x)) in some CSS or markup. */
export const varsRead = (text: string, into = new Set<string>()) => {
  for (const m of text.matchAll(/var\(\s*(--[\w-]+)/g)) into.add(m[1])
  return into
}

/**
 * Drops custom-property definitions nothing reads (Elementor / WordPress define hundreds, e.g.
 * --wp--preset--… and unused kit colours): `read` must hold every var(--x) of all the CSS a page
 * can load and of the markup. Rules / at-rules left empty go too. Keeps the minified form.
 */
export function dropUnusedVars(css: string, read: Set<string>): string {
  const root = postcss.parse(css)
  root.walkDecls(/^--/, (d) => {
    if (!read.has(d.prop)) d.remove()
  })
  let changed = true
  while (changed) {
    changed = false
    root.walk((n) => {
      if ((n.type === 'rule' || (n.type === 'atrule' && n.nodes)) && n.nodes!.length === 0) {
        n.remove()
        changed = true
      }
    })
  }
  return root.toString()
}

/** URLs a CSS text points at (fonts, background images) on kanerika.com. */
export const cssAssetUrls = (css: string) => [...new Set([...css.matchAll(/url\(\s*['"]?(https?:\/\/(?:www\.)?kanerika\.com\/[^'")\s]+)['"]?\s*\)/g)].map((m) => m[1]))]

/** A plain button selector in its focused state: "button:focus", "[type=submit]:focus", 'input[type="button"]:focus'… */
const BUTTON_FOCUS = /(?:^|[\s>])(?:button|(?:input)?\[type="?(?:button|submit)"?\]):focus$/

/**
 * Clicked buttons keep their own look (applied to the shared files by build-shared-css.ts).
 * - The theme's reset and the style kit colour every button on hover AND focus (#c36 pink / kit navy,
 *   white text). A button keeps focus after a click, so it stayed in that colour, and a button whose
 *   own CSS fixes its background (white, !important) was left with white text on white. Focus is
 *   taken out of those rules; hover is unchanged.
 * - Additional CSS removed every focused button's border, and its "outline: 0px auto" drew the
 *   browser's black focus ring around a clicked button. The border stays and the ring rule goes;
 *   keyboard focus keeps the theme's :focus-visible outline rule.
 */
export function buttonFocusFixes(css: string): string {
  const root = postcss.parse(css)
  root.walkRules((rule: Rule) => {
    const focus = rule.selectors.filter((s) => BUTTON_FOCUS.test(s.trim()))
    if (!focus.length) return
    const props = new Set<string>()
    rule.walkDecls((d) => void props.add(d.prop))
    const colours = props.has('background-color') || props.has('background') || props.has('color')
    if (colours && rule.selectors.some((s) => /:hover$/.test(s.trim()))) {
      const rest = rule.selectors.filter((s) => !focus.includes(s))
      if (rest.length) rule.selectors = rest
      else rule.remove()
      return
    }
    rule.walkDecls('outline', (d) => {
      if (/\bauto\b/.test(d.value)) d.remove()
    })
    rule.walkDecls('border', (d) => {
      if (/^0(px)?\s+solid\s+transparent$/.test(d.value.trim())) d.remove()
    })
    if (!rule.nodes.length) rule.remove()
  })
  return root.toString()
}
