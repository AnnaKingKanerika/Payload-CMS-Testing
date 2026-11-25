import React from 'react'

import type { Media as MediaType, Post } from '@/payload-types'

import { getLinker, latest, withDescendants, type Archive, type ListingTemplate } from '@/lib/site/data'
import { docPath } from '@/lib/site/routes'
import '@/sections/sections.css'

import { mediaURL } from '../../Media'
import { Crumbs } from './Crumbs'
import { GlossaryAccordion } from './GlossaryAccordion'
import './listing-layouts.css'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** Heading text with line breaks typed as "<br>" (as in Elementor) or new lines. */
export const withBreaks = (text: string) =>
  text.split(/\s*(?:<br\s*\/?>|\n)\s*/i).flatMap((part, i) => (i ? [<br key={i} />, part] : [part]))

/**
 * Glossary listing (Elementor "Glossary" archive 39719): banner, A–Z letter bar and one collapsible
 * list of terms per letter (the first open). Terms come from the template, in its order; with none
 * there, from the posts of the category, A–Z.
 */
export async function GlossaryListing({ archive, template }: { archive: Archive; template: ListingTemplate }) {
  let terms = (template.glossary?.terms ?? []).map((t) => ({ title: t.title, url: t.url }))
  if (!terms.length) {
    const linker = await getLinker()
    const { docs } = await latest('posts', 1000, { categories: { in: withDescendants(linker, archive.term.id) } })
    terms = (docs as Post[]).map((p) => ({ title: p.title, url: docPath(linker, 'posts', p) })).sort((a, b) => a.title.localeCompare(b.title))
  }
  const groups = LETTERS.map((letter) => ({ letter, terms: terms.filter((t) => t.title.trim().charAt(0).toUpperCase() === letter) }))

  const banner = template.banner
  const image = mediaURL(banner?.image as MediaType, 'large')
  const imageMobile = mediaURL(banner?.imageMobile as MediaType, 'large') ?? image

  return (
    <div className="blx blx--glossary">
      <Crumbs label={archive.term.name} />
      {banner?.heading ? (
        <section className="blx-gb">
          <div className="ks-wrap">
            <div
              className="blx-gb__box"
              style={{
                ...(image ? { ['--blx-bg' as string]: `url(${image})` } : {}),
                ...(imageMobile ? { ['--blx-bg-m' as string]: `url(${imageMobile})` } : {}),
                ...(banner.height ? { ['--blx-h' as string]: `${banner.height}px` } : {}),
              }}
            >
              <div className="blx-gb__text">
                {banner.eyebrow ? <p className="blx-gb__eyebrow">{banner.eyebrow}</p> : null}
                <h1 className="blx-gb__heading">{withBreaks(banner.heading)}</h1>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <h1 className="bl-sr">{archive.term.name}</h1>
      )}
      <section className="blx-gl">
        <div className="ks-wrap">
          <GlossaryAccordion groups={groups} />
        </div>
      </section>
    </div>
  )
}
