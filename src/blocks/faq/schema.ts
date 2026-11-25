/** FAQ questions in a post's content (FAQ blocks) and the page's single FAQPage JSON-LD. */

export type SchemaQA = { question: string; answer: string }

type LNode = { type?: string; fields?: Record<string, unknown>; children?: LNode[] }

/** Questions of every FAQ block in a Lexical document, in order. */
export function faqBlockItems(content: unknown): SchemaQA[] {
  const out: SchemaQA[] = []
  const walk = (nodes: LNode[] | undefined) => {
    for (const n of nodes ?? []) {
      if (n.type === 'block' && n.fields?.blockType === 'faq') {
        for (const item of (n.fields.items as { question?: string; answer?: string }[] | undefined) ?? []) {
          if (item?.question && item.answer) out.push({ question: item.question.trim(), answer: item.answer.trim() })
        }
      }
      walk(n.children)
    }
  }
  walk((content as { root?: LNode } | null | undefined)?.root?.children)
  return out
}

/**
 * One FAQPage for the whole page (Google expects one): FAQ blocks and the ACF FAQ box together.
 * Valid schema.org: Question.name + acceptedAnswer Answer.text.
 */
export function faqPageSchema(items: SchemaQA[]) {
  const seen = new Set<string>()
  const list = items.filter((i) => i.question && i.answer && !seen.has(i.question) && seen.add(i.question))
  if (!list.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: list.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  }
}

/** The JSON-LD as a safe string for a <script type="application/ld+json">. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
