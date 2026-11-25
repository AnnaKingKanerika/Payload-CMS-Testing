import { createServerFeature } from '@payloadcms/richtext-lexical'

import { inserterItems } from '@/blocks/registry'

/**
 * Block inserter: the WordPress-style block library sidebar of the post editor ("+" in the
 * toolbar). The blocks it offers come from src/blocks/registry.ts.
 */
export const BlockInserterFeature = createServerFeature({
  key: 'blockInserter',
  feature: {
    ClientFeature: '/lexical/blockInserter/feature.client#BlockInserterClientFeature',
    clientFeatureProps: { items: inserterItems() },
  },
})
