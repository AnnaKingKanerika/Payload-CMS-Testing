'use client'

import { $createHorizontalRuleNode, createClientFeature, HorizontalRuleNode } from '@payloadcms/richtext-lexical/client'

/**
 * Pasting a horizontal line (<hr>, e.g. in text copied from Google Docs or Word) crashed the
 * editor: "Type horizontalrule in node … does not match registered node …". Payload's editor
 * registers its client HorizontalRuleNode, but the paste rule it inherits from the server node
 * creates a server node. This gives the client node its own paste rule. (Payload 3.94 bug; remove
 * when Payload fixes HorizontalRuleNode.importDOM.)
 */
Object.defineProperty(HorizontalRuleNode, 'importDOM', {
  configurable: true,
  writable: true,
  value: () => ({
    hr: () => ({ conversion: () => ({ node: $createHorizontalRuleNode() }), priority: 0 as const }),
  }),
})

/** Loaded with every editor so the fix above is always in place; adds nothing else. */
export const PasteFixClientFeature = createClientFeature({})
