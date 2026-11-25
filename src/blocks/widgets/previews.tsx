import React from 'react'

/**
 * Editor previews of the widget blocks whose content comes from the website's data (latest posts,
 * archives, term lists, RSS…). The website draws the real widget (src/components/site/widgets);
 * the editor shows what the block will list, with its settings.
 */
export function WidgetSummary({ title, lines, note }: { title: string; lines: (string | false | null | undefined)[]; note?: string }) {
  const shown = lines.filter(Boolean) as string[]
  return (
    <div className="kb-widget-summary">
      <p className="kb-widget-summary__title">{title}</p>
      {shown.length ? (
        <ul className="kb-widget-summary__list">
          {shown.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ) : null}
      <p className="kb-widget-summary__note">{note ?? 'Filled in from the website’s content when the page is shown.'}</p>
    </div>
  )
}

const yes = (v: unknown, label: string) => (v ? label : null)
const count = (v: unknown) => (Array.isArray(v) ? v.length : v ? 1 : 0)

export type ArchivesProps = { title?: string | null; type?: string | null; showCount?: boolean | null; limit?: number | null }
export const ArchivesPreview = (p: ArchivesProps) => (
  <WidgetSummary
    lines={[p.type === 'yearly' ? 'Years' : 'Months', `Up to ${p.limit || 12} ${p.type === 'yearly' ? 'years' : 'months'}`, yes(p.showCount, 'With post counts')]}
    title={p.title || 'Archives'}
  />
)

export type CalendarProps = { title?: string | null; month?: string | null }
export const CalendarPreview = (p: CalendarProps) => (
  <WidgetSummary lines={[p.month === 'current' ? 'This month' : 'The latest month with posts', 'Days with posts link to them']} title={p.title || 'Calendar'} />
)

export type TermsListProps = {
  title?: string | null
  taxonomy?: string | null
  showCount?: boolean | null
  hierarchical?: boolean | null
  hideEmpty?: boolean | null
  dropdown?: boolean | null
}
const TAXONOMY_LABELS: Record<string, string> = {
  categories: 'Categories',
  tags: 'Tags',
  industries: 'Industries',
  services: 'Services',
  domains: 'Domains',
}
export const TermsListPreview = (p: TermsListProps) => (
  <WidgetSummary
    lines={[
      `${TAXONOMY_LABELS[p.taxonomy || 'categories'] ?? p.taxonomy}${p.dropdown ? ' (dropdown)' : ''}`,
      yes(p.showCount, 'With post counts'),
      yes(p.hierarchical, 'Sub-items indented'),
      yes(p.hideEmpty !== false, 'Empty ones hidden'),
    ]}
    title={p.title || TAXONOMY_LABELS[p.taxonomy || 'categories'] || 'Terms'}
  />
)
export const CategoriesListPreview = (p: TermsListProps) => <TermsListPreview {...p} taxonomy="categories" />

export type LatestPostsProps = {
  title?: string | null
  count?: number | null
  categories?: unknown
  layout?: string | null
  columns?: number | null
  showImage?: boolean | null
  showDate?: boolean | null
  showExcerpt?: boolean | null
}
export const LatestPostsPreview = (p: LatestPostsProps) => (
  <WidgetSummary
    lines={[
      `${p.count || 5} newest posts${count(p.categories) ? ` in ${count(p.categories)} categor${count(p.categories) > 1 ? 'ies' : 'y'}` : ''}`,
      p.layout === 'grid' ? `Grid, ${p.columns || 3} columns` : 'List',
      yes(p.showImage, 'Featured image'),
      yes(p.showDate, 'Date'),
      yes(p.showExcerpt, 'Excerpt'),
    ]}
    title={p.title || 'Latest Posts'}
  />
)

export type PageListProps = { title?: string | null; parent?: unknown; depth?: number | null }
export const PageListPreview = (p: PageListProps) => (
  <WidgetSummary
    lines={[p.parent ? 'The sub-pages of the chosen page' : 'All published pages', `${p.depth || 2} level${(p.depth || 2) > 1 ? 's' : ''} deep`]}
    title={p.title || 'Pages'}
  />
)

export type RssProps = { title?: string | null; url?: string | null; count?: number | null; showDate?: boolean | null; showExcerpt?: boolean | null; newTab?: boolean | null }
export const RssPreview = (p: RssProps) => (
  <WidgetSummary
    lines={[p.url ? `Feed: ${p.url}` : 'No feed address yet (Edit)', `${p.count || 5} items`, yes(p.showDate, 'Dates'), yes(p.showExcerpt, 'Summaries')]}
    note="The feed is read by the website (refreshed every 30 minutes)."
    title={p.title || 'RSS'}
  />
)

export type TagCloudProps = { title?: string | null; taxonomy?: string | null; limit?: number | null; showCount?: boolean | null }
export const TagCloudPreview = (p: TagCloudProps) => (
  <WidgetSummary
    lines={[p.taxonomy === 'categories' ? 'Categories' : 'Tags', `Up to ${p.limit || 30}, sized by how many posts use them`, yes(p.showCount, 'With post counts')]}
    title={p.title || 'Tag Cloud'}
  />
)
