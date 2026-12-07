import { RscEntryLexicalField } from '@payloadcms/richtext-lexical/rsc'
import React from 'react'

/**
 * The rich text field of the admin, sending the browser only what its own editor needs.
 *
 * Payload's lexical field (RscEntryLexicalField) sends the browser every entry of the field
 * schema map under the editor's path: the fields of its blocks, but also those of every editor
 * nested inside them, at every level. With the Elementor layout blocks (containers in containers,
 * 11 levels) a page's Content sent ~130,000 entries (49 MB) and each nested editor half of its
 * parent again: opening a page ran the server out of memory (Vercel, 7 Dec 2026).
 *
 * The browser only reads its own level: the blocks inside it ("…lexical_blocks.<block>") and the
 * link / upload drawers' fields. Nested editors are rendered on the server with their own
 * field, so they get their own entries. This hands each editor a view of the map that lists only
 * its own entries; looking an entry up (get / has) still sees the whole map, and a nested editor
 * starts again from the whole map.
 */
const LIF = '.lexical_internal_feature.'

type SchemaMap = Map<string, unknown>

/** Entries per editor path (the part of the key before its last ".lexical_internal_feature."). */
const indexes = new WeakMap<SchemaMap, Map<string, [string, unknown][]>>()

function entriesOf(map: SchemaMap, editorPath: string): [string, unknown][] {
  let index = indexes.get(map)
  if (!index) {
    index = new Map()
    for (const entry of map.entries()) {
      const at = entry[0].lastIndexOf(LIF)
      if (at < 0) continue
      const owner = entry[0].slice(0, at)
      const list = index.get(owner)
      if (list) list.push(entry)
      else index.set(owner, [entry])
    }
    indexes.set(map, index)
  }
  return index.get(editorPath) ?? []
}

/** Iterates one editor's entries; get / has answer from the whole map. */
class EditorView extends Map<string, unknown> {
  constructor(
    readonly whole: SchemaMap,
    entries: [string, unknown][],
  ) {
    super(entries)
  }
  override get(key: string) {
    return this.whole.get(key)
  }
  override has(key: string) {
    return this.whole.has(key)
  }
}

type Args = Parameters<typeof RscEntryLexicalField>[0] & { clientFieldSchemaMap?: SchemaMap }

export function LightLexicalField(args: Args) {
  const given = args.clientFieldSchemaMap
  const whole = given instanceof EditorView ? given.whole : given
  if (!whole) return <RscEntryLexicalField {...args} />
  const schemaPath = String(args.schemaPath ?? args.path ?? (args.clientField as { name?: string } | undefined)?.name ?? '')
  return <RscEntryLexicalField {...args} clientFieldSchemaMap={new EditorView(whole, entriesOf(whole, schemaPath)) as never} />
}
