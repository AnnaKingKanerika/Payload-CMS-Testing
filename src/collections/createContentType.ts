import type { Access, CollectionBeforeChangeHook, CollectionConfig, Condition, Field, PayloadRequest } from 'payload'

import { editorsOrOwnDocs, hasRole, publishedOrLoggedIn, type Role } from '../access'
import { finishDuplicate, markDuplicate } from '../hooks/duplicate'
import { redirectOnUrlChange, rememberPublicUrl } from '../lib/admin/autoRedirect'
import type { WPListConfig } from '../components/admin/ListView/shared'
import { editedByFields, pruneOldVersions, recordEditor } from '../lib/admin/editHistory'
import { primaryCategoryField, setPrimaryCategory } from '../lib/admin/primaryCategory'
import { clearReviewOnPublish, reviewStatusField } from '../lib/admin/review'
import { dropScheduleOnPublish } from '../lib/admin/schedule'
import { previewURL } from '../lib/site/routes'
import { revalidateAfterChange as redirectsAfterChange, revalidateAfterDelete as redirectsAfterDelete } from '../lib/redirects/fields'
import {
  authorField,
  contentField,
  pageContentField,
  excerptField,
  featuredImageField,
  publishedAtField,
  slug,
  taxonomyColumns,
  taxonomyFields,
  titleField,
  wpIdField,
  type Taxonomy,
} from '../fields/shared'

type ContentTypeArgs = {
  slug: string
  singular: string
  plural: string
  /** WordPress post type key, shown to editors for orientation. */
  wpType: string
  /** URL prefix on kanerika.com, e.g. "/case-studies". Empty for posts and pages. */
  urlPrefix?: string
  taxonomies: Taxonomy[]
  /** WordPress "supports": excerpt and author only where WordPress has them. */
  hasExcerpt?: boolean
  hasAuthor?: boolean
  /** ACF field groups: one box each below the editor, as WordPress shows them. */
  metaBoxes?: MetaBox[]
  /** Extra fields in the main column, right below the content editor (e.g. Page Sections). */
  mainFields?: Field[]
  /** Boxes right below the title, above the content editor (e.g. Webinar Details). */
  topBoxes?: MetaBox[]
  /** Extra fields in the sidebar's Summary panel (e.g. Parent Page, Template). */
  summaryFields?: Field[]
  /** Extra sidebar panels, placed right after Categories (e.g. Primary Category, Read time). */
  sidebarFields?: Field[]
  /** Sidebar panels placed right after one taxonomy's panel, e.g. { webinarStatus: [...] }. */
  afterTaxonomy?: Record<string, Field[]>
  uniqueSlug?: boolean
  overrides?: Partial<CollectionConfig>
}

/** One ACF field group, shown as a box below the editor. */
export type MetaBox = {
  /** The ACF group's title in WordPress. */
  label: string
  description?: string
  /** ACF location rule, e.g. inCategory('blogs') or childOf('/services/'). Not set: always shown. */
  condition?: Condition
  fields: Field[]
}

const toBox = (box: MetaBox): Field => ({
  type: 'collapsible',
  label: box.label,
  admin: {
    initCollapsed: false,
    description: box.description,
    condition: box.condition,
    className: 'kc-metabox',
  },
  fields: box.fields,
})

/**
 * Builds a WordPress-style content type laid out like the Gutenberg editor:
 * - main column: big title, the content editor, then one box per ACF field group;
 *   the SEO plugin adds its "SEO" box at the end (payload.config.ts, tabbedUI off);
 * - sidebar: Summary (URL slug, publish date, author…), Featured image, Excerpt,
 *   then Categories, Tags and the other taxonomies.
 * Collapsible boxes and the sidebar are layout only: field names and stored data are unchanged.
 */
export const createContentType = ({
  slug: collectionSlug,
  singular,
  plural,
  wpType,
  urlPrefix,
  taxonomies,
  hasExcerpt = false,
  hasAuthor = false,
  metaBoxes = [],
  mainFields = [],
  topBoxes = [],
  summaryFields = [],
  sidebarFields = [],
  afterTaxonomy = {},
  uniqueSlug = true,
  overrides = {},
}: ContentTypeArgs): CollectionConfig => ({
  slug: collectionSlug,
  labels: { singular, plural },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'slug', '_status', 'publishedAt', 'updatedAt'],
    // Payload's own list query (run before our list view, its result sent to the browser unused)
    // loads only the list columns, not whole documents: without it every Pages list visit carried
    // ~3 MB of Elementor layouts.
    enableListViewSelectAPI: true,
    description: `Content type: ${wpType}${urlPrefix ? ` · URL: ${urlPrefix}/{slug}/` : ''}`,
    // WordPress-style list screen (src/components/admin/ListView), configured below in `custom`.
    components: {
      views: {
        list: { Component: '/components/admin/ListView#ListView' },
      },
      // Editor toolbar: labelled Preview, and Publish whose arrow menu has Save Draft,
      // Schedule Publish, Switch to Draft and Cancel schedule (src/components/admin/EditorButtons).
      edit: {
        PreviewButton: '/components/admin/EditorButtons#PreviewButton',
        PublishButton: '/components/admin/EditorButtons#PublishButton',
        // Full-screen editing: "All Posts" back button, side menu closed while editing, Inter font
        // (src/components/admin/EditorChrome).
        // RedirectPrompt: after a save that changes the published URL, offers a 301 redirect.
        // UpdateHistory: "Latest Update" button, who saved this document in the last 3 days.
        beforeDocumentControls: [
          '/components/admin/EditorChrome#EditorChrome',
          '/components/admin/RedirectPrompt#RedirectPrompt',
          '/components/admin/UpdateHistory#UpdateHistory',
          // LeavePrompt: leaving a live page with unpublished (autosaved) edits: Discard or Publish.
          '/components/admin/LeavePrompt#LeavePrompt',
          // Last Modified / Created at the top right of the header (where the tabs were).
          '/components/admin/EditorMenu#EditorHeaderMeta',
        ],
        // ⋮ menu: Edit · Versions · API (the header tabs) · Discard changes.
        editMenuItems: ['/components/admin/EditorMenu#EditorMenuItems'],
      },
    },
    custom: {
      wpList: {
        hasAuthor,
        hasExcerpt,
        hasReview: hasReview(hasAuthor, collectionSlug),
        taxonomies: taxonomyColumns(taxonomies),
      } satisfies WPListConfig,
    },
    // "Preview" button: opens the page on the website, drafts included.
    preview: (doc, { req }) => absolutePreviewURL(req, collectionSlug, doc?.id as number | undefined),
    // Live Preview: the website side by side with the editor, refreshed on every autosave.
    livePreview: {
      url: ({ data, req }) => absolutePreviewURL(req, collectionSlug, data?.id),
      breakpoints: [
        { label: 'Mobile', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 820, height: 1180 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
  },
  access: {
    read: publishedOrLoggedIn,
    // Who may add one: admins and editors; authors only where there is an author field (they can
    // then edit what they made). Elsewhere create matches update / delete, so nobody makes a
    // document they cannot edit afterwards. The SEO team edits SEO data, it does not add content.
    create: createAccess(hasAuthor),
    update: seoTeamOrEditorsOrOwnDocs(hasAuthor),
    delete: editorsOrOwnDocsIfAuthored(hasAuthor),
  },
  // WordPress Trash: "Trash" sets deletedAt (hidden from the site and lists, restorable);
  // only "Delete Permanently" in the Trash view removes a document for good.
  trash: true,
  versions: {
    // schedulePublish: WordPress's Scheduled status (Publish menu > Schedule, and Quick Edit in the list).
    // showSaveDraftButton: a "Save Draft" button next to Publish, also with autosave on.
    drafts: { autosave: { interval: 2000, showSaveDraftButton: true }, schedulePublish: true },
    maxPerDoc: 50,
  },
  fields: [
    // Main column: big in-place title and the content editor, styled as Gutenberg's canvas
    // (src/app/(payload)/custom.scss).
    {
      ...titleField,
      // A title that wraps onto more lines instead of scrolling (src/components/admin/CanvasTitle).
      admin: { ...titleField.admin, components: { Field: '/components/admin/CanvasTitle#CanvasTitle' } },
    } as Field,
    ...topBoxes.map(toBox),
    // Pages and Webinars also offer the Elementor layout blocks (migrated Elementor landing pages).
    // Their edit screens stay light thanks to src/lexical/lightField.tsx (they ran out of memory on
    // Vercel without it, 7 Dec 2026).
    (() => {
      const field = collectionSlug === 'pages' || collectionSlug === 'webinars' ? pageContentField : contentField
      return { ...field, admin: { ...field.admin, className: 'kc-canvas-content' } } as Field
    })(),
    ...mainFields,
    // Gutenberg's "Meta Boxes" bar: hides / shows the boxes below it (src/components/admin/MetaBoxes).
    {
      name: 'kcMetaBoxes',
      type: 'ui',
      admin: { components: { Field: '/components/admin/MetaBoxes#MetaBoxesToggle' } },
    },
    ...metaBoxes.map(toBox),

    // Sidebar (Gutenberg "Post" panel)
    {
      type: 'collapsible',
      label: 'Summary',
      admin: { position: 'sidebar', initCollapsed: false, className: 'kc-panel' },
      fields: [
        slug({ unique: uniqueSlug }),
        publishedAtField,
        ...(hasAuthor ? [authorField] : []),
        ...summaryFields,
      ],
    },
    { ...featuredImageField, admin: { ...featuredImageField.admin, position: 'sidebar' } } as Field,
    ...(hasExcerpt
      ? [{ ...excerptField, admin: { ...excerptField.admin, position: 'sidebar', description: 'Shown in listings and search results.' } } as Field]
      : []),
    ...withAfterCategories(
      // Posts: Primary Category right below Categories.
      taxonomyFields(taxonomies).flatMap((f) => [
        f,
        ...('name' in f && f.name === 'categories' && hasPrimaryCategory(collectionSlug) ? [primaryCategoryField] : []),
        ...(('name' in f && afterTaxonomy[f.name]) || []),
      ]),
      sidebarFields,
    ),
    // A duplicate clears the WordPress ID and is marked as a copy (finishDuplicate, below).
    { ...wpIdField, hooks: { ...('hooks' in wpIdField ? wpIdField.hooks : {}), beforeDuplicate: [markDuplicate] } } as Field,
    ...editedByFields,
    ...(hasReview(hasAuthor, collectionSlug) ? [reviewStatusField] : []),
  ],
  ...overrides,
  hooks: {
    ...overrides.hooks,
    // clearRedirectCache: a redirect to this page / post points at its URL, which may have changed.
    // pruneOldVersions: 60 days of revisions per document (src/lib/admin/editHistory.ts).
    // redirectOnUrlChange: a 301 when Quick Edit or a scheduled publish changes the live URL
    // (the edit screen asks the editor instead: RedirectPrompt).
    afterChange: [...(overrides.hooks?.afterChange ?? []), dropScheduleOnPublish, redirectsAfterChange, redirectOnUrlChange, pruneOldVersions],
    afterDelete: [...(overrides.hooks?.afterDelete ?? []), redirectsAfterDelete],
    // recordEditor: who saved each version, for the "Latest Update" popup.
    // finishDuplicate: a duplicate is a draft without the original's canonical URL.
    // setPrimaryCategory: keeps Primary Category one of the ticked categories (src/lib/admin/primaryCategory.ts).
    // clearReviewOnPublish: publishing ends "Pending Review" (src/lib/admin/review.ts).
    beforeChange: [
      ...(overrides.hooks?.beforeChange ?? []),
      finishDuplicate,
      setPublishedDateOnFirstPublish,
      ...(taxonomies.includes('categories') && hasPrimaryCategory(collectionSlug) ? [setPrimaryCategory] : []),
      ...(hasReview(hasAuthor, collectionSlug) ? [clearReviewOnPublish] : []),
      recordEditor,
      rememberPublicUrl,
    ],
  },
})

/**
 * WordPress sets the post date when a post is first published: so does this, when Published Date
 * is still empty (a date typed in by hand, or set earlier, is kept).
 */
const setPublishedDateOnFirstPublish: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data?._status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) {
    data.publishedAt = new Date().toISOString()
  }
  return data
}

/**
 * The preview URL on this server. Absolute, so the Live Preview iframe and its messages
 * use the same origin as the admin, locally and on Vercel.
 */
export function absolutePreviewURL(
  req: PayloadRequest,
  collection: string,
  id: number | string | undefined,
): string | null {
  const path = previewURL(collection, id)
  if (!path) return null
  const configured = process.env.NEXT_PUBLIC_SERVER_URL || req.payload.config.serverURL
  if (configured) return `${configured.replace(/\/$/, '')}${path}`
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!host) return path
  const proto =
    req.headers.get('x-forwarded-proto')?.split(',')[0] ??
    (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https')
  return `${proto}://${host}${path}`
}

/** Primary Category only on Posts: the only type whose URL, breadcrumbs and label use a category. */
const hasPrimaryCategory = (collection: string) => collection === 'posts'

/** "Pending Review" where authors write (Pages are editors-only). */
const hasReview = (hasAuthor: boolean, collection: string) => hasAuthor && collection !== 'pages'

/** Puts extra sidebar panels right after Categories (or at the end when there is none). */
function withAfterCategories(taxonomies: Field[], extra: Field[]): Field[] {
  const i = taxonomies.findIndex((f) => 'name' in f && f.name === 'categories')
  if (i < 0) return [...taxonomies, ...extra]
  return [...taxonomies.slice(0, i + 1), ...extra, ...taxonomies.slice(i + 1)]
}

/** Create: admins and editors; authors where they own what they make (an author field). */
function createAccess(hasAuthor: boolean): Access {
  return ({ req }) => {
    const user = req.user as { role?: Role | null } | null
    // The SEO team keeps creating as before (they can update everything, delete nothing).
    if (hasRole(user, 'administrator', 'editor', 'seo-team')) return true
    // Authors only where they own what they make (an author field): elsewhere they could not edit it again.
    return hasAuthor && hasRole(user, 'author')
  }
}

/** Collections without an author field cannot use the "own documents" rule. */
function editorsOrOwnDocsIfAuthored(hasAuthor: boolean): Access {
  return hasAuthor
    ? editorsOrOwnDocs
    : ({ req }) => {
        const role = (req.user as { role?: string } | null)?.role
        return role === 'administrator' || role === 'editor'
      }
}

/** Update rule: the delete rule, plus the SEO team, who edit SEO metadata on any document. */
function seoTeamOrEditorsOrOwnDocs(hasAuthor: boolean): Access {
  const base = editorsOrOwnDocsIfAuthored(hasAuthor)
  return (args) => {
    if ((args.req.user as { role?: string } | null)?.role === 'seo-team') return true
    return base(args)
  }
}
