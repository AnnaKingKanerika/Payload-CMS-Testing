import { BlocksFeature, EXPERIMENTAL_TableFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import type { Block, Condition, Field } from 'payload'

import { editorsOnlyField } from '../access'
import { lightEditor } from '../lexical/lightEditor'
import { withSafeLinks } from '../lexical/linkUrl'
import { WIDGET_TYPES } from './widgetTypes'

/**
 * Elementor layout blocks: the pages migrated from kanerika.com keep Elementor's structure, so
 * they keep its spacing and formatting exactly (the page's own Elementor CSS is stored on the page
 * and applies to the same elements, see src/elementor/render.tsx):
 *   "Layout container" (elContainer) - an Elementor container; its children are in a nested editor;
 *   "Layout widget"   (elWidget)    - a heading, text, image, button, icon box, list, counter,
 *                                      tabs / accordion / carousel… with its content as fields.
 * They are global blocks (payload.config.ts `blocks`), referenced by slug, so containers can hold
 * containers at any depth. Stored inside the page's rich text JSON: no database tables.
 */
export const EL_BLOCKS = ['elContainer', 'elWidget'] as const

/**
 * The editor inside layout containers and panels: text features + the layout blocks. Its generated
 * TypeScript type is a plain object: its blocks contain this same editor again, and spelling that
 * out would never end (payload generate:types would overflow the stack).
 */
const elementorLexical = lightEditor(
  lexicalEditor({
    features: ({ defaultFeatures }) => [...withSafeLinks(defaultFeatures), EXPERIMENTAL_TableFeature(), BlocksFeature({ blocks: [...EL_BLOCKS] })],
  }),
)
/**
 * How deep containers can sit inside containers in the admin editor. The admin maps every field of
 * every block for each nesting level, and containers can hold containers without end, so Payload
 * would recurse forever ("Maximum call stack size exceeded": pages could not be opened). The
 * deepest migrated page uses 10 levels; each level doubles the map (containers and panels), so the
 * limit stays close to that.
 */
const MAX_NESTING = 11

/** Inside an Elementor editor's import-map pass (nested ones add nothing new: same components). */
let inImportMap = 0

export const elementorEditor = (async (args: Parameters<typeof elementorLexical>[0]) => {
  const adapter = await elementorLexical(args)
  const generateSchemaMap = adapter.generateSchemaMap
  const generateImportMap = adapter.generateImportMap
  return {
    ...adapter,
    // The same endless nesting when Payload lists the admin components (the "import map", rebuilt on
    // every dev reload): stack overflow, and the dev server stalled for minutes.
    generateImportMap: generateImportMap
      ? (a: Parameters<NonNullable<typeof generateImportMap>>[0]) => {
          if (inImportMap) return
          inImportMap++
          try {
            return generateImportMap(a)
          } finally {
            inImportMap--
          }
        }
      : undefined,
    outputSchema: () => ({ type: 'object', additionalProperties: true }),
    generateSchemaMap: generateSchemaMap
      ? (a: Parameters<NonNullable<typeof generateSchemaMap>>[0]) =>
          (a.schemaPath.split('.lexical_internal_feature.').length - 1 >= MAX_NESTING ? a.schemaMap : generateSchemaMap(a))
      : undefined,
  }
}) as unknown as typeof elementorLexical

/** Long enough for detailed SVG illustrations and long HTML (Payload's default limit is 40,000). */
const LONG = 2_000_000

const shown =
  (...types: string[]): Condition =>
  (_data, sibling) =>
    types.includes(String((sibling as { widgetType?: string })?.widgetType ?? ''))

/** Element id / classes: copied from kanerika.com; the page's CSS targets them. */
const identityRow: Field[] = [
  {
    type: 'row',
    fields: [
      {
        name: 'elementId',
        label: 'Element ID',
        type: 'text',
        admin: { width: '30%', description: 'Elementor element id: the page CSS styles this element by it. Keep it unless you restyle the element.' },
      },
      { name: 'classes', label: 'CSS classes', type: 'text', admin: { width: '50%', description: 'Space-separated, as on kanerika.com.' } },
      {
        // Elementor's "CSS ID": the target of #links on the page (e.g. a "Start Listening" button) and of its scripts.
        name: 'htmlId',
        label: 'HTML id (anchor)',
        type: 'text',
        admin: { width: '20%', description: 'For links to #this-id. Optional.' },
      },
    ],
  },
]

/**
 * The technical settings copied from kanerika.com, kept out of the way in a closed "Advanced"
 * part so the editor shows content first (a collapsible: no change to the stored data).
 */
const advanced = (fields: Field[]): Field => ({
  type: 'collapsible',
  label: 'Advanced (styling)',
  // Copied from kanerika.com; the page's styling uses them. Change only to restyle.
  admin: { initCollapsed: true, className: 'kc-el-advanced' },
  fields,
})

export const ElContainerBlock: Block = {
  slug: 'elContainer',
  interfaceName: 'ElContainerBlock',
  labels: { singular: 'Container', plural: 'Containers' },
  admin: { disableBlockName: true, components: { Label: '/components/admin/ElBlockLabel#ElContainerLabel' } },
  fields: [
    { name: 'content', label: false, type: 'richText', editor: elementorEditor },
    advanced([
      ...identityRow,
      {
        type: 'row',
        fields: [
          {
            name: 'tag',
            label: 'HTML tag',
            type: 'select',
            defaultValue: 'div',
            options: ['div', 'section', 'header', 'footer', 'article', 'aside', 'nav', 'a'].map((v) => ({ label: v, value: v })),
            admin: { width: '25%' },
          },
          {
            name: 'boxed',
            label: 'Boxed (inner width wrapper)',
            type: 'checkbox',
            admin: { width: '35%', description: 'Elementor "Boxed": content kept to the page width inside a full-width background.' },
          },
          { name: 'link', label: 'Link (tag "a")', type: 'text', admin: { width: '40%', condition: (_d, s) => s?.tag === 'a' } },
        ],
      },
    ]),
    { name: 'dataSettings', type: 'text', admin: { hidden: true } },
  ],
}

export { WIDGET_TYPES } from './widgetTypes'

export const ElWidgetBlock: Block = {
  slug: 'elWidget',
  interfaceName: 'ElWidgetBlock',
  labels: { singular: 'Widget', plural: 'Widgets' },
  admin: { disableBlockName: true, components: { Label: '/components/admin/ElBlockLabel#ElWidgetLabel' } },
  fields: [
    {
      name: 'widgetType',
      label: 'Type',
      type: 'select',
      required: true,
      options: Object.entries(WIDGET_TYPES).map(([value, label]) => ({ label, value })),
      admin: { width: '50%' },
    },
    // What each widget shows.
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          label: 'Text / title',
          type: 'textarea',
          maxLength: LONG,
          admin: { width: '70%', rows: 2, condition: shown('heading', 'button', 'icon-box', 'image-box', 'counter') },
        },
        {
          name: 'titleTag',
          label: 'Tag',
          type: 'select',
          options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div', 'span'].map((v) => ({ label: v, value: v })),
          admin: { width: '30%', condition: shown('heading', 'icon-box', 'image-box', 'counter') },
        },
      ],
    },
    // Appearance → Styles: a shared look that replaces this element's own design (render.ts adds kc-bv-… / kc-hv-…).
    {
      name: 'buttonStyle',
      label: 'Style',
      type: 'text',
      admin: {
        condition: shown('button'),
        custom: { kind: 'buttons' },
        components: { Field: '/components/admin/Appearance/StyleSelect#StyleSelect' },
        description: 'A button style of Appearance → Styles. Editing the style changes every button that uses it.',
      },
    },
    {
      name: 'headingStyle',
      label: 'Style',
      type: 'text',
      admin: {
        condition: shown('heading'),
        custom: { kind: 'headings' },
        components: { Field: '/components/admin/Appearance/StyleSelect#StyleSelect' },
        description: 'A heading style of Appearance → Styles: its font and sizes replace this heading’s own.',
      },
    },
    { name: 'body', label: 'Text', type: 'richText', admin: { condition: shown('text-editor') } },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      maxLength: LONG,
      admin: { rows: 3, condition: shown('icon-box', 'image-box') },
    },
    {
      type: 'row',
      fields: [
        { name: 'prefix', type: 'text', admin: { width: '25%', condition: shown('counter') } },
        { name: 'number', type: 'text', admin: { width: '25%', condition: shown('counter') } },
        { name: 'suffix', type: 'text', admin: { width: '25%', condition: shown('counter') } },
      ],
    },
    {
      name: 'image',
      label: 'Image',
      type: 'upload',
      relationTo: 'media',
      // Not populated when the page is read: the renderer loads all of a page's media in one query.
      maxDepth: 0,
      admin: { condition: shown('image', 'image-box', 'video') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'url',
          label: 'Link / video URL',
          type: 'text',
          admin: { width: '75%', condition: shown('heading', 'button', 'image', 'icon-box', 'image-box', 'icon', 'video') },
        },
        { name: 'newTab', label: 'New tab', type: 'checkbox', admin: { width: '25%', condition: shown('heading', 'button', 'image', 'icon-box', 'image-box', 'icon') } },
      ],
    },
    {
      name: 'icon',
      label: 'Icon (SVG)',
      type: 'textarea',
      maxLength: LONG,
      admin: { rows: 2, condition: shown('button', 'icon-box', 'icon'), description: 'SVG markup.' },
    },
    {
      name: 'items',
      label: 'Items',
      type: 'array',
      admin: { condition: shown('icon-list', 'nested-accordion', 'accordion', 'nested-tabs', 'nested-carousel', 'image-carousel') },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', label: 'Text / title', type: 'text', admin: { width: '60%' } },
            { name: 'url', label: 'Link', type: 'text', admin: { width: '40%' } },
          ],
        },
        { name: 'icon', label: 'Icon (SVG)', type: 'textarea', maxLength: LONG, admin: { rows: 2 } },
        { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', maxDepth: 0 },
        { name: 'content', label: 'Panel content', type: 'richText', editor: elementorEditor },
        advanced([
          {
            type: 'row',
            fields: [
              { name: 'elementId', label: 'Panel element ID', type: 'text', admin: { width: '50%' } },
              { name: 'classes', label: 'Panel CSS classes', type: 'text', admin: { width: '50%' } },
            ],
          },
        ]),
      ],
    },
    {
      name: 'template',
      label: 'Reuse Template',
      type: 'relationship',
      relationTo: 'reuse-templates',
      maxDepth: 0,
      admin: { condition: shown('template'), description: 'A section shared by several pages: edit it in Appearance → Reuse Templates to change it everywhere.' },
    },
    {
      name: 'html',
      label: 'HTML',
      type: 'code',
      // Shown as written, scripts included: administrators and editors only. Enforced on save by
      // the editor hook in src/lexical/linkUrl.ts (ScriptGuardFeature), as Payload does not run
      // field access inside rich text blocks on save.
      access: { create: editorsOnlyField, update: editorsOnlyField },
      admin: {
        language: 'html',
        condition: shown('html', 'static', 'form', 'text-editor'),
        description:
          'Shown as written. For "Text", used instead of the text above when filled (formatting the text editor cannot hold). Only administrators and editors can change it.',
      },
    },
    advanced(identityRow),
    // How the widget is drawn: Elementor's markup details, copied from kanerika.com.
    { name: 'markup', type: 'json', admin: { hidden: true } },
    { name: 'dataSettings', type: 'text', admin: { hidden: true } },
  ],
}

/**
 * A migrated page's (or Reuse Template's) Elementor styling: the WordPress id its CSS is scoped to
 * (".elementor-<id>"), the classes WordPress put on <body> (some CSS starts from them) and the CSS
 * itself, already reduced to what the page uses (scripts/pages/elementor/css.ts).
 */
export const elementorLayoutField: Field = {
  name: 'elementor',
  label: 'Elementor layout',
  type: 'group',
  admin: {
    position: 'sidebar',
    description: 'Styling copied from kanerika.com for the layout blocks of this page. Leave it unless you know the page CSS.',
    condition: (data) => Boolean((data as { elementor?: { wpId?: number } })?.elementor?.wpId),
  },
  fields: [
    { name: 'wpId', label: 'Elementor id', type: 'number', admin: { readOnly: true } },
    { name: 'bodyClasses', label: 'Wrapper classes', type: 'text' },
    { name: 'css', label: 'CSS', type: 'code', admin: { language: 'css' } },
  ],
}
