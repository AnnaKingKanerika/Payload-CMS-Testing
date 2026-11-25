'use client'

import { createClientFeature } from '@payloadcms/richtext-lexical/client'

import { BlockInserterSidebar, type InserterClientProps } from './Sidebar'

/** Client side of the block inserter: the sidebar, as a plugin of the editor. */
export const BlockInserterClientFeature = createClientFeature<InserterClientProps>({
  plugins: [{ Component: BlockInserterSidebar, position: 'normal' }],
})
