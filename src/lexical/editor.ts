import { BlocksFeature, EXPERIMENTAL_TableFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

import { payloadBlocks } from '@/blocks/registry'
import { EL_BLOCKS } from '@/elementor/blocks'

import { BlockInserterFeature } from './blockInserter/feature.server'
import { withSafeLinks } from './linkUrl'
import { PasteFixFeature } from './pasteFix/feature.server'

/**
 * The editor of the posts' (and other content types') main content: Payload's default features,
 * the registry's blocks (src/blocks/registry.ts) and the block library sidebar. Other rich text
 * fields keep the default editor (payload.config.ts).
 */
export const contentEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...withSafeLinks(defaultFeatures),
    // Tables (block library "Table"): Payload's table editor, drawn on the website by its default converter.
    EXPERIMENTAL_TableFeature(),
    BlocksFeature({ blocks: payloadBlocks() }),
    BlockInserterFeature(),
    PasteFixFeature(),
  ],
})

/**
 * Pages: the same, plus the Elementor layout blocks of migrated pages (src/elementor/blocks.ts).
 * Kept to Pages: those blocks nest into each other, which makes the editor heavy to open (posts
 * took 30-70 s to open while they had them, without using them).
 */
export const pageEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...withSafeLinks(defaultFeatures),
    EXPERIMENTAL_TableFeature(),
    BlocksFeature({ blocks: [...payloadBlocks(), ...EL_BLOCKS] }),
    BlockInserterFeature(),
    PasteFixFeature(),
  ],
})

/**
 * The editor of a "Reusable block" (Reuse Templates): the same blocks, except "Reusable block"
 * itself (a reusable block cannot contain one), and no sidebar.
 */
export const reusableBlockEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...withSafeLinks(defaultFeatures),
    EXPERIMENTAL_TableFeature(),
    BlocksFeature({ blocks: [...payloadBlocks(['reusable']), ...EL_BLOCKS] }),
    PasteFixFeature(),
  ],
})

/** Every other rich text field (payload.config.ts default): Payload's features + the paste fix. */
export const defaultEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [...withSafeLinks(defaultFeatures), PasteFixFeature()],
})
