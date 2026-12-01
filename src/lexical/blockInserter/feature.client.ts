'use client'

import { createClientFeature } from '@payloadcms/richtext-lexical/client'

import { QuickInserter } from './QuickInserter'
import { BlockInserterSidebar, type InserterClientProps } from './Sidebar'

/** Client side of the block inserter: the sidebar and the quick inserter ("+" beside a line), as plugins of the editor. */
export const BlockInserterClientFeature = createClientFeature<InserterClientProps>({
  plugins: [
    { Component: BlockInserterSidebar, position: 'normal' },
    { Component: QuickInserter, position: 'normal' },
  ],
})
