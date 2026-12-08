import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { Card } from '@/components/site/blocks'
import { PreviewBar } from '@/components/site/PreviewBar'
import { PageSchema, RuleSchemas } from '@/components/site/SchemaCode'
import { PageTemplate } from '@/components/site/templates/PageTemplate'
import { getHomePage, getLinker, getSeoSettings, isPreview, latest } from '@/lib/site/data'
import { seoMetadata } from '@/lib/site/metadata'
import { docPath } from '@/lib/site/routes'

/** Cached like every website page, see src/app/(frontend)/[...segments]/page.tsx. */
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHomePage()
  const seo = await getSeoSettings()
  if (home) return seoMetadata(await getLinker(), 'pages', home as never, await isPreview(), seo)
  return {
    title: { absolute: 'Kanerika | AI, Data Analytics & Automation Services' },
    description: 'Kanerika helps enterprises turn data into outcomes with AI, analytics, data engineering and automation.',
  }
}

/**
 * The home page. A CMS page whose URL path is /home/ is shown here if one exists;
 * until then, a home page with the latest content.
 */
export default async function HomePage() {
  const preview = await isPreview()
  const home = await getHomePage()
  if (home) {
    return (
      <>
        {preview ? <PreviewBar path="/" status={home._status} /> : null}
        <PageTemplate page={home} />
        <PageSchema doc={home} path="/" />
        <RuleSchemas doc={home} kind="home" path="/" />
      </>
    )
  }

  const linker = await getLinker()
  const [{ docs: posts }, { docs: caseStudies }, { docs: webinars }] = await Promise.all([
    latest('posts', 6),
    latest('case-studies', 3),
    latest('webinars', 3),
  ])

  return (
    <>
      {preview ? <PreviewBar path="/" /> : null}
      <section className="hero hero--home">
        <div className="container">
          <p className="eyebrow eyebrow--light">AI · Data · Automation</p>
          <h1>Turn your data into decisions, and your decisions into outcomes.</h1>
          <p className="hero__lead">
            Kanerika helps enterprises build with Agentic AI, modern data platforms and intelligent automation.
          </p>
          <div className="hero__actions">
            <Link href="/contact-us/" className="btn btn--accent">
              Book a Free Consultation
            </Link>
            <Link href="/services/" className="btn btn--ghost">
              Explore Services
            </Link>
          </div>
        </div>
      </section>

      <Listing title="Latest Insights" items={posts.map((p) => ({ id: p.id, href: docPath(linker, 'posts', p), title: p.title, image: p.featuredImage, text: p.excerpt }))} />
      <Listing tint title="Case Studies" items={caseStudies.map((c) => ({ id: c.id, href: docPath(linker, 'case-studies', c), title: c.title, image: c.featuredImage, text: c.banner_subtitle }))} />
      <Listing title="Events & Webinars" items={webinars.map((w) => ({ id: w.id, href: docPath(linker, 'webinars', w), title: w.title, image: w.carousel_image ?? w.featuredImage }))} />
    </>
  )
}

function Listing({ title, items, tint }: { title: string; tint?: boolean; items: (Parameters<typeof Card>[0] & { id: number })[] }) {
  if (!items.length) return null
  return (
    <section className={`section${tint ? ' section--tint' : ''}`}>
      <div className="container">
        <h2 className="section__title">{title}</h2>
        <div className="card-grid">
          {items.map(({ id, ...item }) => (
            <Card key={id} {...item} />
          ))}
        </div>
      </div>
    </section>
  )
}
