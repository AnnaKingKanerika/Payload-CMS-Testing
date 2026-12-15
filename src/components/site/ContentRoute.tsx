import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import React from 'react'

import { PreviewBar } from '@/components/site/PreviewBar'
import { ArchiveTemplate } from '@/components/site/templates/ArchiveTemplate'
import { AuthorTemplate } from '@/components/site/templates/AuthorTemplate'
import { CaseStudyTemplate } from '@/components/site/templates/CaseStudyTemplate'
import { PageTemplate } from '@/components/site/templates/PageTemplate'
import { PostTemplate } from '@/components/site/templates/PostTemplate'
import { ArticleSchema } from '@/components/site/ArticleSchema'
import { BreadcrumbSchema, PageSchema, RuleSchemas, WebPageSchema } from '@/components/site/SchemaCode'
import { modifiedDate } from '@/lib/site/postDates'
import { ResourceTemplate } from '@/components/site/templates/ResourceTemplate'
import { WebinarTemplate } from '@/components/site/templates/WebinarTemplate'
import { getLinker, getSeoSettings, isPreview, resolvePath, type ContentDoc } from '@/lib/site/data'
import { archiveMetadata, authorMetadata, seoMetadata, withSiteName } from '@/lib/site/metadata'
import { docPath } from '@/lib/site/routes'

export type Query = Record<string, string | string[] | undefined>

/**
 * A website page by its path: used by the cached route (src/app/(frontend)/[...segments]) and the
 * live route (src/app/(frontend)/kc-live/[...segments]), so both draw exactly the same page.
 */
export async function contentMetadata(segments: string[]): Promise<Metadata> {
  const resolved = await resolvePath(segments)
  const seo = await getSeoSettings()
  if (resolved.kind === 'archive') return archiveMetadata(resolved, seo)
  if (resolved.kind === 'author') return authorMetadata(resolved, seo)
  if (resolved.kind !== 'doc') return { title: { absolute: withSiteName('Page not found', seo) } }
  return seoMetadata(await getLinker(), resolved.collection, resolved.doc as never, await isPreview(), seo)
}

export async function ContentPage({ segments, query }: { segments: string[]; query: Query }) {
  const resolved = await resolvePath(segments)

  if (resolved.kind === 'redirect') {
    // Keep the query string (e.g. listing filters), unless the rule sets its own.
    const qs = new URLSearchParams(
      Object.entries(query).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : v === undefined ? [] : [[k, v]])),
    ).toString()
    const to = qs && !resolved.to.includes('?') ? `${resolved.to}?${qs}` : resolved.to
    if (resolved.permanent) permanentRedirect(to)
    redirect(to)
  }
  if (resolved.kind === 'not-found') notFound()

  const preview = await isPreview()
  if (resolved.kind === 'archive') {
    return (
      <>
        {preview ? <PreviewBar path={resolved.basePath} /> : null}
        <ArchiveTemplate archive={resolved} query={query} />
        <BreadcrumbSchema name={resolved.term.name} path={resolved.basePath} />
        <RuleSchemas kind="archive" path={resolved.basePath} title={resolved.term.name} />
      </>
    )
  }

  if (resolved.kind === 'author') {
    return (
      <>
        <AuthorTemplate archive={resolved} query={query} />
        <BreadcrumbSchema name={resolved.user.name} path={resolved.basePath} />
        <RuleSchemas kind="author" path={resolved.basePath} title={resolved.user.name} />
      </>
    )
  }

  const linker = await getLinker()
  return (
    <>
      {preview ? (
        <PreviewBar path={docPath(linker, resolved.collection, resolved.doc as never)} status={resolved.doc._status} />
      ) : null}
      <Template {...resolved} query={query} />
      {resolved.collection === 'posts' ? (
        <ArticleSchema
          modified={modifiedDate(resolved.doc, linker)}
          path={docPath(linker, 'posts', resolved.doc as never)}
          post={resolved.doc}
          siteName={(await getSeoSettings()).siteName}
        />
      ) : null}
      <BreadcrumbSchema
        doc={resolved.doc}
        name={(resolved.doc as { title?: string | null }).title}
        path={docPath(linker, resolved.collection, resolved.doc as never)}
      />
      {resolved.collection !== 'posts' ? (
        <WebPageSchema doc={resolved.doc} kind={resolved.collection} path={docPath(linker, resolved.collection, resolved.doc as never)} />
      ) : null}
      <PageSchema doc={resolved.doc} path={docPath(linker, resolved.collection, resolved.doc as never)} />
      <RuleSchemas doc={resolved.doc} kind={resolved.collection} path={docPath(linker, resolved.collection, resolved.doc as never)} />
    </>
  )
}

function Template(props: ContentDoc & { query?: Record<string, string | string[] | undefined> }) {
  switch (props.collection) {
    case 'posts':
      return <PostTemplate post={props.doc} />
    case 'pages':
      return <PageTemplate page={props.doc} />
    case 'case-studies':
      return <CaseStudyTemplate cs={props.doc} />
    case 'webinars':
      return <WebinarTemplate webinar={props.doc} />
    case 'checklists':
    case 'data-sheets':
    case 'pillar-pages':
      // Knowledge Hub pages show one linked article at a time: ?topic=<article slug>.
      return <ResourceTemplate collection={props.collection} doc={props.doc} query={props.query} />
  }
}
