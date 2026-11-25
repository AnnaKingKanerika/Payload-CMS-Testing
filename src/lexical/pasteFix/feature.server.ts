import { createServerFeature } from '@payloadcms/richtext-lexical'

/** Fixes pasting horizontal lines (see feature.client.ts). Added to every editor. */
export const PasteFixFeature = createServerFeature({
  key: 'pasteFix',
  feature: { ClientFeature: '/lexical/pasteFix/feature.client#PasteFixClientFeature' },
})
