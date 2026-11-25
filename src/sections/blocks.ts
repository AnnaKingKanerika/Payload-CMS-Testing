import type { Block, Field } from 'payload'

import { CardCarousel } from './cardCarousel/config'
import { CaseStudySlider } from './caseStudySlider/config'
import { ContactSection } from './contact/config'
import { CtaBanner } from './ctaBanner/config'
import { anchorField, visibilityField } from './fields'
import { FlipTabs } from './flipTabs/config'
import { GuidelinesTable } from './guidelinesTable/config'
import { IconFeatures } from './iconFeatures/config'
import { PageBanner } from './pageBanner/config'
import { RequestForm } from './requestForm/config'
import { TextImage } from './textImage/config'
import { HeroSlider } from './hero/config'
import { LogoStrip } from './logos/config'
import { StackedCards } from './stackedCards/config'
import { Testimonials } from './testimonials/config'
import { ToolTabs } from './toolTabs/config'
import { VideoCarousel } from './videoCarousel/config'

/**
 * Page sections, in the order editors see them in "Add Section". Each one is a Payload block
 * (config only here, no React) rendered by RenderSections.tsx. To add a section: create
 * src/sections/<name>/{config.ts, Component.tsx, styles.css}, list the config here and the
 * component in RenderSections.tsx, then run `npm run generate:types` and `generate:importmap`.
 */
const SECTIONS: Block[] = [
  PageBanner,
  HeroSlider,
  LogoStrip,
  FlipTabs,
  StackedCards,
  ToolTabs,
  CaseStudySlider,
  CardCarousel,
  Testimonials,
  CtaBanner,
  VideoCarousel,
  IconFeatures,
  TextImage,
  GuidelinesTable,
  RequestForm,
  ContactSection,
]

/** Every section also gets "Anchor ID" and "Hide on", in a collapsed "Section settings" box. */
const settings: Field = {
  type: 'collapsible',
  label: 'Section settings',
  admin: { initCollapsed: true },
  fields: [{ type: 'row', fields: [{ ...anchorField, admin: { ...anchorField.admin, width: '50%' } } as Field, { ...visibilityField, admin: { width: '50%' } } as Field] }],
}

/**
 * Short database names: Postgres allows 63 characters per table / enum name, and nested section
 * fields (e.g. pages_blocks_case_study_slider_slides_secondary_button_style) go past that.
 * Sections created before this list keep their original names (renaming would recreate tables).
 */
const DB_NAMES: Record<string, string> = {
  stackedCards: 'stack',
  caseStudySlider: 'cases',
  cardCarousel: 'cards',
  testimonials: 'testi',
  ctaBanner: 'cta',
  videoCarousel: 'videos',
  flipTabs: 'flip',
  toolTabs: 'tools',
  pageBanner: 'pban',
  iconFeatures: 'ifeat',
  textImage: 'timg',
  guidelinesTable: 'gtab',
  requestForm: 'rqform',
}

export const sectionBlocks: Block[] = SECTIONS.map((b) => ({
  ...b,
  ...(DB_NAMES[b.slug] ? { dbName: DB_NAMES[b.slug] } : {}),
  fields: [...b.fields, settings],
}))

/**
 * "Container": shows a Reusable Container (src/collections/Containers.ts) here. Only on pages,
 * not inside containers, so a container never contains itself.
 */
export const ContainerBlock: Block = {
  slug: 'container',
  dbName: 'cntr',
  labels: { singular: 'Container (reusable)', plural: 'Containers (reusable)' },
  interfaceName: 'ContainerSectionBlock',
  fields: [
    {
      name: 'container',
      label: 'Reusable Container',
      type: 'relationship',
      relationTo: 'containers',
      required: true,
      admin: { description: 'Edit the container itself (Manage > Reusable Containers) to change it on every page.' },
    },
  ],
}

/** The "Sections" field on pages: the page is built from these, top to bottom. */
export const sectionsField: Field = {
  name: 'sections',
  label: 'Page Sections',
  type: 'blocks',
  blocks: [...sectionBlocks, ContainerBlock],
  labels: { singular: 'Section', plural: 'Sections' },
  admin: {
    initCollapsed: true,
    description: 'Full-width sections, top to bottom (like Elementor). When a page has sections, they replace the standard page header.',
  },
}
