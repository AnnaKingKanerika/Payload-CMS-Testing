/** Choices of the SEO box's "Schema Article Type" (JSON-LD @type of the page's article markup). */
export const SCHEMA_TYPES = [
  { label: 'Blog Posting (default for posts)', value: 'BlogPosting' },
  { label: 'Article', value: 'Article' },
  { label: 'News Article', value: 'NewsArticle' },
  { label: 'Technical Article', value: 'TechArticle' },
  { label: 'Report', value: 'Report' },
  { label: 'Scholarly Article', value: 'ScholarlyArticle' },
  { label: 'Web Page (no article markup)', value: 'WebPage' },
] as const

export type SchemaType = (typeof SCHEMA_TYPES)[number]['value']

export const isSchemaType = (v: unknown): v is SchemaType => SCHEMA_TYPES.some((t) => t.value === v)
