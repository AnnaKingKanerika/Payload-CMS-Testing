# WordPress redirects: validation

Source: redirects-2026-11-26.json (1033 rules, WordPress Redirection plugin). Checked against the WordPress content snapshot (posts, pages, case studies, resources, webinars, categories, tags).

**Result: 1018 redirects to import** (15 removed or not importable).

| Check | Rules | What happens |
|---|---|---|
| Disabled in WordPress | 9 | Removed: switched off, they do nothing. |
| Redirect to itself | 0 | Removed: source and target are the same address. |
| Duplicates (same source, same target) | 5 | Removed: one copy kept. |
| Conflicting duplicates (same source, different target) | 0 | Removed: WordPress only ever runs the first one (kept). Check the kept target is the right one. |
| Loops | 0 | Removed: they send visitors in a circle. |
| Chains flattened | 0 | Kept, pointed straight at the final page (one hop instead of several: better for SEO). |
| Pattern (regex) rules | 8 | Imported as pattern rules ("Pattern (regex)" ticked), checked after the exact addresses, in WordPress order. |
| Not a redirect (404 / 410 / pass-through / other domain) | 1 | Not imported: the CMS answers unknown addresses with 404 by itself. |
| 307 / 308 codes | 0 | Kept as 302 / 301 (the CMS offers those two). |
| Source is a live page | 2 | Kept, but check: on WordPress the redirect hides that page; on the new site the page will show instead. Unpublish the page or delete the redirect. |
| Target not found | 1 | Kept, but check: the target was not in the WordPress snapshot of 19 Nov (deleted, renamed, a listing page, or created later). |

## Disabled in WordPress (9)

Removed: switched off, they do nothing.

- #2495 `/blogs/data-analytics` → `/blogs/ai-data-analytics/` (301, 14 hits)
- #2914 `/services/ai-consulting-services/` → `/services/ai/` (301, 0 hits)
- #3024 `/blogs/it-staff-augmentation/` → `/blogs/it-staff-augmentation-guid/` (301, 0 hits)
- #3176 `/blogs/modern-data-stack/` → `(none)` (410, 0 hits)
- #3051 `/ai-roi-calculator-2/` → `/ap-automation-roi-calculator/` (301, 0 hits)
- #3052 `/ap-automation-roi-calculator/` → `/ai-roi-calculator-2/` (301, 0 hits)
- #3201 `/ai-consulting-services/` → `/services/ai-consulting-services/` (301, 0 hits)
- #3120 `/services/migration/sap-s-4hana-migration/` → `/services/migration/sap-s4hana-migration/` (301, 0 hits)
- #3126 `/product/smart-pricing/` → `/product/ai-inventory-optimization/` (301, 0 hits)

## Duplicates (same source, same target) (5)

Removed: one copy kept.

- #3187 `/blogs/azure-databricks-vs-snowflake/` → `/blogs/databricks-vs-snowflake/` (301, 0 hits) [same as #2956, removed]
- #3493 `/glossary-generative-ai/` → `/glossary/about-generative-ai/` (301, 0 hits, "GSC fix Nov 19 2026 (Medium links)") [same as #3464, removed]
- #3564 `/data-blog/what-is-data-quality` → `/blogs/bad-data-quality/` (301, 0 hits, "GSC fix Nov 19 2026 (Medium links)") [same as #3547, removed]
- #3575 `/blogs/strategizing-process-automation/` → `/blogs/process-automation/` (301, 0 hits, "GSC fix Nov 19 2026 (Medium links)") [same as #2313, removed]
- #3576 `/blogs/the-ultimate-process-automation-tools-comparison-guide/` → `/blogs/process-automation/` (301, 0 hits, "GSC fix Nov 19 2026 (Medium links)") [same as #2303, removed]

## Pattern (regex) rules (8)

Imported as pattern rules ("Pattern (regex)" ticked), checked after the exact addresses, in WordPress order.

- #3332 `^/wp-content/uploads/complianz/css/banner-\{banner_id\}-\{type\}\.css` → `/wp-content/uploads/complianz/css/banner-1-optout.css` (301, 0 hits, "GSC fix Nov 19 2026")
- #3333 `^/(wp-content/(plugins|uploads|themes/[^/]+)/)?\*$` → `/` (301, 0 hits, "GSC fix Nov 19 2026")
- #3178 `^/(?:"|")https?:/+(?:www\.)?kanerika\.com/+([^/"%]+)/+([^/"%]+)(?:/|"|")*$` → `/$1/$2/` (301, 0 hits)
- #3293 `^/datasheet-page/(.+)$` → `/datasheets/$1` (301, 0 hits)
- #3329 `^/(blogs|blog|data-blog|whitepapers|case-studies|datasheets|datasheet-page|events-and-webinars|glossary|insights|newsroom|infographics)/([^/]+)/feed/?$` → `/$1/$2/` (301, 0 hits, "GSC fix Nov 19 2026")
- #3330 `^/(19|20)[0-9]{2}/[0-9]{2}(/[0-9]{2})?/?$` → `/resources/blogs/` (301, 0 hits, "GSC fix Nov 19 2026")
- #3331 `^/author/kanishka_goel(/.*)?$` → `/resources/blogs/` (301, 0 hits, "GSC fix Nov 19 2026")
- #3615 `^/data-blog/everything-you-need-to-know-about-devops(/.*)?$` → `/services/custom-software-development/` (301, 0 hits, "Medium link fix Nov 20 2026")

## Not a redirect (404 / 410 / pass-through / other domain) (1)

Not imported: the CMS answers unknown addresses with 404 by itself.

- #3200 `/9d64267ddb334f89997f0c12da36b5af.txt` → `https://kanerika.com/wp-content/uploads/2026/11/9d64267ddb334f89997f0c12da36b5af.txt` (301, 0 hits, "IndexNow key file") [the new site serves this file itself (public/)]

## Source is a live page (2)

Kept, but check: on WordPress the redirect hides that page; on the new site the page will show instead. Unpublish the page or delete the redirect.

- #3199 `/blogs/enterprise-data-modernization/` → `https://kanerika.com/blogs/data-modernization/` (301, 0 hits) [source is a published post]
- #2939 `/blogs/llama-3-vs-llama-2/` → `/blogs/open-source-llms/` (301, 0 hits) [source is a published post]

## Target not found (1)

Kept, but check: the target was not in the WordPress snapshot of 19 Nov (deleted, renamed, a listing page, or created later).

- #3275 `/glossary-robotic-process-automation/` → `/glossary/robotic-process-automation/` (301, 0 hits) [target `/glossary/robotic-process-automation/` not found in the WordPress snapshot]
