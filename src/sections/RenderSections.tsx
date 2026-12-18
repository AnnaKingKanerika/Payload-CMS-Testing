import React from 'react'

import type { Container, Page } from '@/payload-types'
import { getGetStartedSections, getPayloadClient } from '@/lib/site/data'

import { CardCarousel } from './cardCarousel/Component'
import { CaseStudySlider } from './caseStudySlider/Component'
import { ContactSection } from './contact/ContactSection'
import { CtaBanner } from './ctaBanner/CtaBanner'
import { FlipTabs } from './flipTabs/FlipTabs'
import { GuidelinesTable } from './guidelinesTable/GuidelinesTable'
import { IconFeatures } from './iconFeatures/IconFeatures'
import { PageBanner } from './pageBanner/PageBanner'
import { RequestForm } from './requestForm/RequestForm'
import { TextImage } from './textImage/TextImage'
import { HeroSlider } from './hero/HeroSlider'
import { LogoStrip } from './logos/LogoStrip'
import { StackedCards } from './stackedCards/StackedCards'
import { Testimonials } from './testimonials/Testimonials'
import { ToolTabs } from './toolTabs/ToolTabs'
import { VideoCarousel } from './videoCarousel/VideoCarousel'
import { hideClasses } from './ui'
import './sections.css'

type Section = NonNullable<Page['sections']>[number]

/** Section block type → component (see blocks.ts). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COMPONENTS: Record<string, React.ComponentType<{ block: any }>> = {
  heroSlider: HeroSlider,
  logoStrip: LogoStrip,
  flipTabs: FlipTabs,
  stackedCards: StackedCards,
  toolTabs: ToolTabs,
  caseStudySlider: CaseStudySlider,
  cardCarousel: CardCarousel,
  testimonials: Testimonials,
  ctaBanner: CtaBanner,
  videoCarousel: VideoCarousel,
  contactSection: ContactSection,
  pageBanner: PageBanner,
  iconFeatures: IconFeatures,
  textImage: TextImage,
  guidelinesTable: GuidelinesTable,
  requestForm: RequestForm,
}

/** Section lists of pages and of Reusable Containers (a container holds no "Container" section). */
type Sections = Page['sections'] | Container['sections']

/** Slug of the "Let’s Transform Your Business" Get Started form container. */
export const GET_STARTED_CONTAINER = 'get-started-form'

/** A Reusable Container by ID (or populated), drawn with its own sections. */
async function ContainerSections({ container }: { container?: number | Container | null }) {
  if (!container) return null
  const doc =
    typeof container === 'object'
      ? container
      : await (await getPayloadClient()).findByID({ collection: 'containers', id: container, depth: 2 }).catch(() => null)
  return doc ? <RenderSections sections={doc.sections} /> : null
}

/**
 * A Reusable Container by slug, for templates without page sections (posts, listing pages, case
 * studies), e.g. <GlobalContainer slug="get-started-form" />. Nothing is shown if it does not exist.
 */
export async function GlobalContainer({ slug }: { slug: string }) {
  // The Get Started form is edited in Reuse Templates → "Get Started form" (a Reusable block built
  // from sections); the container of the same name is only the fallback while that has none.
  if (slug === GET_STARTED_CONTAINER) {
    const sections = await getGetStartedSections()
    if (sections.length) return <RenderSections sections={sections as Sections} />
  }
  const { docs } = await (await getPayloadClient()).find({ collection: 'containers', where: { slug: { equals: slug } }, limit: 1, depth: 2 })
  return docs[0] ? <RenderSections sections={docs[0].sections} /> : null
}

/** Renders a page's sections top to bottom; unknown or empty sections are skipped. */
export function RenderSections({ sections }: { sections?: Sections }) {
  if (!sections?.length) return null
  return (
    <>
      {sections.map((block: Section, i) => {
        if (block.blockType === 'container') {
          return <ContainerSections container={(block as { container?: number | Container | null }).container} key={block.id ?? i} />
        }
        const Component = COMPONENTS[block.blockType]
        if (!Component) return null
        const b = block as Section & { anchor?: string | null; hideOn?: string[] | null }
        const hide = hideClasses(b.hideOn)
        const el = <Component block={block} key={block.id ?? i} />
        return b.anchor || hide ? (
          <div className={hide || undefined} id={b.anchor || undefined} key={block.id ?? i}>
            {el}
          </div>
        ) : (
          el
        )
      })}
    </>
  )
}
