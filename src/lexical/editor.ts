import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical'

import { payloadBlocks } from '@/blocks/registry'

import { BlockInserterFeature } from './blockInserter/feature.server'

/**
 * The editor of the posts' / pages' main content: Payload's default features, the registry's
 * blocks (src/blocks/registry.ts) and the block library sidebar. Other rich text fields keep the
 * default editor (payload.config.ts).
 */
export const contentEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [...defaultFeatures, BlocksFeature({ blocks: payloadBlocks() }), BlockInserterFeature()],
})

/**
 * The editor of a "Reusable block" (Reuse Templates): the same blocks, except "Reusable block"
 * itself (a reusable block cannot contain one), and no sidebar.
 */
export const reusableBlockEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [...defaultFeatures, BlocksFeature({ blocks: payloadBlocks(['reusable']) })],
})
