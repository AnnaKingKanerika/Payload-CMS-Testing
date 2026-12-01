'use client'

import type { SanitizedClientEditorConfig } from '@payloadcms/richtext-lexical'
import { $createBlockNode, BlockNode } from '@payloadcms/richtext-lexical/client'
import {
  $addUpdateTag,
  HISTORY_MERGE_TAG,
  SKIP_DOM_SELECTION_TAG,
  $createParagraphNode,
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getPreviousSelection,
  $getRoot,
  $getSelection,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  RootNode,
  type LexicalEditor,
  type LexicalNode,
} from '@payloadcms/richtext-lexical/lexical'

import type { InserterItem } from '@/blocks/registry'

/** Where a block goes: before / after a top-level node, or (null) after the selected block. */
export type DropTarget = { key: string | null; place: 'before' | 'after' } | null

/** Where the drop line is drawn on screen, with the target it stands for. */
export type DropLine = { target: NonNullable<DropTarget>; top: number; left: number; width: number }

/**
 * Built-in entries that Payload's own "/" menu inserts (key of the slash menu item). They run on an
 * empty paragraph placed where the block goes. Entries not listed (Paragraph) need only that paragraph.
 */
const SLASH_ITEM: Record<string, string> = {
  image: 'upload',
  // Text blocks (src/blocks/library/text.ts): Heading starts as an H2, the size is changed in the
  // editor's toolbar. Table opens Payload's "rows / columns" dialog.
  heading: 'heading-2',
  list: 'unorderedList',
  'numbered-list': 'orderedList',
  checklist: 'checklist',
  quote: 'blockquote',
  table: 'table',
  separator: 'horizontalRule',
}

/**
 * The node's ancestor that sits directly in the content (the root). Not getTopLevelElement(): a
 * table cell is a "shadow root", so for a line inside a table that returns the line itself, and
 * blocks inserted after a table landed inside its first cell.
 */
const $topLevelOf = (node: LexicalNode | null | undefined): LexicalNode | null => {
  let n: LexicalNode | null | undefined = node
  while (n && n.getParent() && n.getParent()!.getKey() !== 'root') n = n.getParent()
  return n && n.getParent()?.getKey() === 'root' ? n : null
}

/**
 * The last block the cursor was in. Kept here because the editor's own selection is not reliable
 * once focus moves to the sidebar (a click or Enter on a box).
 */
let lastBlockKey: string | null = null
/**
 * The block the cursor was in at the last update. Only a change of it moves lastBlockKey, so a
 * block inserted from the sidebar (which does not move the cursor) stays the insertion point:
 * blocks inserted one after another land in that order, as in WordPress.
 */
let lastCursorKey: string | null = null
/** The empty line made for a Table / Separator from the sidebar, removed once it is inserted after it. */
let tablePlaceholderKey: string | null = null

export function registerSelectionTracker(editor: LexicalEditor) {
  return editor.registerUpdateListener(({ editorState }) => {
    editorState.read(() => {
      const top = $topLevelOf($getSelection()?.getNodes()[0])
      const key = top?.getKey() ?? null
      if (key && key !== lastCursorKey) lastBlockKey = key
      lastCursorKey = key
    })
  })
}

/** The selected top-level block (the block the cursor is / was last in), if any. */
function $selectedTopLevel(): LexicalNode | null {
  const remembered = lastBlockKey ? $getNodeByKey(lastBlockKey) : null
  if (remembered?.isAttached()) return remembered
  return $topLevelOf(($getSelection() ?? $getPreviousSelection())?.getNodes()[0])
}

const $isEmptyParagraph = (n: LexicalNode | null) => Boolean(n && $isParagraphNode(n) && n.getTextContent().trim() === '' && n.getChildrenSize() === 0)

/** Puts a node where the block goes. */
function $place(node: LexicalNode, target: DropTarget) {
  const root = $getRoot()
  if (target) {
    const ref = target.key ? $getNodeByKey(target.key) : null
    const top = $topLevelOf(ref)
    if (!top) root.append(node)
    else if (target.place === 'before') top.insertBefore(node)
    // After an empty line (the quick inserter's "+" on a blank line): the block takes its place.
    else if ($isEmptyParagraph(top)) top.replace(node)
    else top.insertAfter(node)
    return
  }
  // Click: after the selected block; an empty paragraph is replaced, like WordPress.
  const selected = $selectedTopLevel()
  if (!selected) root.append(node)
  else if ($isEmptyParagraph(selected)) selected.replace(node)
  else selected.insertAfter(node)
}

/**
 * Blocks just inserted, waiting for Payload's follow-up update: after a block appears, Payload
 * loads its form and writes the default values into it in a second update. That update is merged
 * into the insert's history entry, so one Undo removes the block (and one Redo brings it back).
 */
const awaitingDefaults = new Set<string>()

export function registerInsertHistory(editor: LexicalEditor) {
  return editor.registerNodeTransform(BlockNode, (node) => {
    if (awaitingDefaults.delete(node.getKey())) $addUpdateTag(HISTORY_MERGE_TAG)
  })
}

/**
 * Keeps an empty paragraph after a block that ends the content (a block, image, line or table),
 * so there is always a line to click and type below it, as WordPress's "type / to choose a block".
 * The paragraph is merged into the change that caused it (one Undo).
 */
export function registerTrailingParagraph(editor: LexicalEditor) {
  return editor.registerNodeTransform(RootNode, (root) => {
    // A table from the sidebar is built after the empty line made for it (Payload's table dialog
    // inserts next to the cursor): remove that line once the table is in, so no gap is left above.
    if (tablePlaceholderKey) {
      const ph = $getNodeByKey(tablePlaceholderKey)
      const next = ph?.getNextSibling()
      if (!ph?.isAttached()) tablePlaceholderKey = null
      else if ((next?.getType() === 'table' || next?.getType() === 'horizontalrule') && $isEmptyParagraph(ph)) {
        tablePlaceholderKey = null
        $addUpdateTag(HISTORY_MERGE_TAG)
        ph.remove()
      }
    }
    const last = root.getLastChild()
    if (!last) return
    const typable = $isElementNode(last) && !$isDecoratorNode(last) && last.getType() !== 'table'
    if (typable) return
    $addUpdateTag(HISTORY_MERGE_TAG)
    root.append($createParagraphNode())
  })
}

/**
 * Inserts a registry entry: at the drop target, or after the selected block when clicked.
 * Each insert is one editor update, so Undo / Redo take it back in one step.
 */
export function insertEntry(editor: LexicalEditor, editorConfig: SanitizedClientEditorConfig, item: InserterItem, target: DropTarget) {
  if (item.kind === 'block') {
    let key = ''
    editor.update(
      () => {
        // Leave the DOM selection alone: focus stays on the sidebar (a click / Enter on a box), and
        // moving it into the editor mid-commit would fire focus handlers inside Lexical's read phase.
        $addUpdateTag(SKIP_DOM_SELECTION_TAG)
        const node = $createBlockNode({ ...item.fields, blockName: '', blockType: item.slug } as never)
        $place(node, target)
        key = node.getKey()
      },
      { discrete: true },
    )
    // The next block clicked in the sidebar goes after this one.
    if (key) lastBlockKey = key
    // Registered after the insert is committed, so only Payload's follow-up update is merged.
    if (key) {
      awaitingDefaults.add(key)
      setTimeout(() => awaitingDefaults.delete(key), 10_000)
    }
    return
  }

  // Built-in node: an empty paragraph where the block goes, with the cursor in it. The editor is
  // focused first, so placing the cursor does not fire a focus event while Lexical commits…
  editor.getRootElement()?.focus({ preventScroll: true })
  editor.update(
    () => {
      const p = $createParagraphNode()
      $place(p, target)
      p.select()
      tablePlaceholderKey = item.slug === 'table' || item.slug === 'separator' ? p.getKey() : null
    },
    { discrete: true },
  )
  // …then Payload's own command for the block turns it into that block (Image opens the media picker).
  const key = SLASH_ITEM[item.slug]
  if (key) {
    const slashItem = editorConfig.features.slashMenu.groups.flatMap((g) => g.items).find((i) => i.key === key)
    slashItem?.onSelect({ editor, queryString: '' })
  }
  editor.focus()
}

/**
 * The drop target under the pointer while dragging: the gap between two top-level blocks of the
 * content, nearest to the pointer. Null when the pointer is outside the content (the drop cancels).
 */
export function dropLineAt(editor: LexicalEditor, x: number, y: number): DropLine | null {
  try {
    return findDropLine(editor, x, y)
  } catch {
    return null // never break the editor while dragging
  }
}

function findDropLine(editor: LexicalEditor, x: number, y: number): DropLine | null {
  const root = editor.getRootElement()
  if (!root) return null
  const r = root.getBoundingClientRect()
  if (x < r.left - 48 || x > r.right + 48 || y < r.top - 24 || y > r.bottom + 48) return null
  const kids = [...root.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.getBoundingClientRect().height > 0)
  const line = (el: HTMLElement | null, place: 'before' | 'after', top: number): DropLine => ({
    // editor.read: the DOM → node lookup needs this editor to be the active one.
    target: { key: el ? editor.read(() => $getNearestNodeFromDOMNode(el)?.getKey() ?? null) : null, place },
    top,
    left: r.left,
    width: r.width,
  })
  if (!kids.length) return line(null, 'after', r.top + 4)
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i].getBoundingClientRect()
    if (y < k.top + k.height / 2) {
      const prev = i > 0 ? kids[i - 1].getBoundingClientRect().bottom : k.top - 8
      return line(kids[i], 'before', (prev + k.top) / 2)
    }
  }
  return line(kids[kids.length - 1], 'after', kids[kids.length - 1].getBoundingClientRect().bottom + 4)
}

