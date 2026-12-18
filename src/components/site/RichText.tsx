import type { SerializedEditorState, SerializedLexicalNode } from '@payloadcms/richtext-lexical/lexical'
import {
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'
import React from 'react'

import type { Media as MediaType } from '@/payload-types'
import { getForm, getLinker, getReusableBlock } from '@/lib/site/data'
import { RenderSections } from '@/sections/RenderSections'
import { docPath, type Linker } from '@/lib/site/routes'
import { linkRel } from '@/lexical/linkRel'

import { BLOCK_REGISTRY, isBlockEntry } from '@/blocks/registry'
import { faqBlockItems, faqPageSchema, jsonLd } from '@/blocks/faq/schema'

import { type BuilderField, FormBuilderForm } from './FormBuilderForm'
import { mediaURL } from './Media'
import { WIDGET_RENDERERS } from './widgets'
import { YouTubeFeedServer } from './YouTubeFeed/YouTubeFeedServer'
import { parseFeedShortcode } from '@/lib/youtube/server'
import { PodcastFeedServer } from './PodcastFeed/PodcastFeedServer'
import { parsePodcastShortcode } from '@/lib/podcast/server'
import '@/blocks/blocks.css'

/**
 * Editor blocks (src/blocks/registry.ts): each rendered by its registry Component, as in the editor.
 * Widgets that list the site's content (latest posts, archives, terms, RSS, Custom HTML…) have a
 * website renderer of their own (src/components/site/widgets); their registry Component is only
 * the editor view.
 */
const blockConverters = Object.fromEntries(
  BLOCK_REGISTRY.filter(isBlockEntry).map((e) => [
    e.slug,
    ({ node }: { node: { fields: Record<string, unknown> } }) => {
      if (e.slug === 'reusable') return <ReusableBlock template={node.fields.template} />
      if (e.slug === 'form') return <FormBlock form={node.fields.form} heading={node.fields.heading as string | undefined} />
      if (e.slug === 'youtubeFeed') return <YouTubeFeedServer feed={node.fields.feed} />
      if (e.slug === 'podcastFeed') return <PodcastFeedServer feed={node.fields.feed} />
      // [podcast-feed id=…] in a Shortcode block.
      if (e.slug === 'shortcode' && parsePodcastShortcode(node.fields.code as string)) return <PodcastFeedServer shortcode={node.fields.code as string} />
      // [youtube-feed id=…] / WordPress's [youtube-feed feed=…] in a Shortcode block.
      if (e.slug === 'shortcode' && parseFeedShortcode(node.fields.code as string)) return <YouTubeFeedServer shortcode={node.fields.code as string} />
      const Widget = WIDGET_RENDERERS[e.slug]
      return Widget ? <>{Widget(node.fields)}</> : <e.Component {...node.fields} />
    },
  ]),
)

/**
 * "Reusable block": the content of the Reuse Template it points to (published, or the draft while
 * previewing), so editing that template once updates every page that uses it.
 */
async function ReusableBlock({ template }: { template: unknown }) {
  const id = template && typeof template === 'object' ? (template as { id: number }).id : (template as number | undefined)
  const block = id ? await getReusableBlock(id) : null
  if (!block) return null
  // Sections are full width: they leave the text column a post's content sits in (blocks.css).
  return (
    <div className="kb-reusable">
      {block.sections.length ? (
        <div className="kb-reusable__sections">
          <RenderSections sections={block.sections as never} />
        </div>
      ) : null}
      {block.content ? <RichText data={block.content as Content} faqSchema={false} /> : null}
    </div>
  )
}

/**
 * "Form" block: a Form Builder form (Payload Form → All Forms). Messages and the confirmation text are drawn
 * here on the server; the fields and the submit are the client part (FormBuilderForm).
 */
async function FormBlock({ form, heading }: { form: unknown; heading?: string }) {
  const id = form && typeof form === 'object' ? (form as { id: number }).id : (form as number | undefined)
  const doc = id ? await getForm(id) : null
  if (!doc) return null
  const linker = await getLinker()
  const fields: BuilderField[] = await Promise.all(
    (doc.fields ?? []).map(async (f) => {
      const field = f as unknown as BuilderField & { message?: Content }
      if (field.blockType !== 'message') return field
      return { ...field, html: <RichText data={field.message} faqSchema={false} /> }
    }),
  )
  const ref = doc.redirect?.reference
  const redirectTo =
    doc.confirmationType !== 'redirect'
      ? null
      : doc.redirect?.type === 'reference' && ref && typeof ref.value === 'object'
        ? docPath(linker, ref.relationTo, ref.value as never)
        : doc.redirect?.url || null
  return (
    <div className="fb-block">
      {heading ? <h3 className="fb-block__heading">{heading}</h3> : null}
      <FormBuilderForm
        confirmation={
          doc.confirmationMessage ? <RichText data={doc.confirmationMessage as Content} faqSchema={false} /> : <p>Thank you! We have received your message.</p>
        }
        fields={fields}
        formId={doc.id}
        formName={doc.title}
        recaptcha={(doc as { recaptcha?: boolean | null }).recaptcha !== false}
        redirectTo={redirectTo}
        submitLabel={doc.submitButtonLabel || 'Submit'}
      />
    </div>
  )
}

type Content = { root: unknown; [k: string]: unknown } | null | undefined

/** Plain text of a Lexical node tree. */
const textOf = (node: unknown): string => {
  const n = node as { text?: string; children?: unknown[] }
  if (typeof n?.text === 'string') return n.text
  return (n?.children ?? []).map(textOf).join('')
}

export const anchorId = (text: string) =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

/** H2 headings of a rich text field, for the post's table of contents. */
export const headingsOf = (content: Content): { id: string; text: string }[] => {
  const children = (content?.root as { children?: unknown[] } | undefined)?.children ?? []
  return children
    .filter((n) => (n as { type?: string; tag?: string }).type === 'heading' && (n as { tag?: string }).tag === 'h2')
    .map((n) => textOf(n).trim())
    .filter(Boolean)
    .map((text) => ({ id: anchorId(text), text }))
}

/** Payload's link converters, with rel="" carrying the link's nofollow / sponsored / ugc setting. */
const linkConverters = (linker: Linker) => {
  const base = LinkJSXConverter({
    internalDocToHref: ({ linkNode }) => {
      const { relationTo, value } = linkNode.fields.doc ?? {}
      if (!relationTo || typeof value !== 'object' || !value) return '#'
      return docPath(linker, relationTo, value as never)
    },
  })
  const withRel =
    <A extends { node: { fields: { newTab?: boolean | null; rel?: unknown } } }>(convert: (args: A) => React.ReactNode) =>
    (args: A) => {
      const el = convert(args)
      return React.isValidElement(el) ? React.cloneElement(el as React.ReactElement<{ rel?: string }>, { rel: linkRel(args.node.fields) }) : el
    }
  return { link: withRel(base.link as never), autolink: withRel(base.autolink as never) }
}

const makeConverters = (linker: Linker): JSXConvertersFunction => ({ defaultConverters }) => ({
  ...defaultConverters,
  ...linkConverters(linker),
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag as 'h2'
    const children = nodesToJSX({ nodes: node.children })
    const id = node.tag === 'h2' || node.tag === 'h3' ? anchorId(textOf(node)) : undefined
    return <Tag id={id}>{children}</Tag>
  },
  upload: ({ node }) => {
    const media = node.value as MediaType | number
    if (!media || typeof media !== 'object') return null
    const url = mediaURL(media, 'large')
    if (!url) return null
    if (media.mimeType && !media.mimeType.startsWith('image/')) {
      return (
        <p>
          <a href={media.url ?? url} target="_blank" rel="noopener noreferrer">
            {media.filename ?? 'Download'}
          </a>
        </p>
      )
    }
    return (
      <figure className="rt-figure">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={media.alt ?? ''} width={media.width ?? undefined} height={media.height ?? undefined} loading="lazy" />
        {media.caption ? <figcaption>{media.caption}</figcaption> : null}
      </figure>
    )
  },
  // A paragraph holding only a YouTube feed shortcode ([youtube-feed id=3]): the feed.
  paragraph: (args) => {
    const text = (args.node.children ?? []).map((c) => (c as { text?: string }).text ?? '').join('')
    if (text.includes('[youtube-feed') && parseFeedShortcode(text)) return <YouTubeFeedServer shortcode={text} />
    if (text.includes('[podcast-feed') && parsePodcastShortcode(text)) return <PodcastFeedServer shortcode={text} />
    const fallback = defaultConverters.paragraph
    return typeof fallback === 'function' ? fallback(args) : null
  },
  blocks: blockConverters,
})

/**
 * Rich text on the website. `faqSchema` (default on): one FAQPage JSON-LD for the FAQ blocks in it.
 * Pages that also show the ACF FAQ box turn it off and merge both into one (see <FAQ>).
 */
export async function RichText({ data, className, faqSchema = true }: { data: Content; className?: string; faqSchema?: boolean }) {
  if (!data?.root) return null
  const converters = makeConverters(await getLinker())
  const schema = faqSchema ? faqPageSchema(faqBlockItems(data)) : null
  return (
    <>
      <LexicalRichText
        className={['prose', className].filter(Boolean).join(' ')}
        converters={converters}
        data={data as unknown as SerializedEditorState<SerializedLexicalNode>}
      />
      {schema ? <script dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} type="application/ld+json" /> : null}
    </>
  )
}

/** Plain text of a rich text field, paragraphs separated by spaces. */
export const plainText = (data: Content): string => {
  const blocks = ((data?.root as { children?: unknown[] } | undefined)?.children ?? []).map(textOf)
  return blocks.join(' ').replace(/\s+/g, ' ').trim()
}

/** True when a rich text field has any visible content. */
export const hasText = (data: Content) => Boolean(data?.root && textOf(data.root).trim())
