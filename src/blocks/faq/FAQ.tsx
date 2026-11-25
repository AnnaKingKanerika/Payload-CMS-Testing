import React from 'react'

export type FAQItem = { question?: string | null; answer?: string | null }
export type FAQProps = { title?: string | null; items?: FAQItem[] | number | null }

/**
 * FAQ block: a heading and questions that open to show their answers (website and editor preview).
 * The FAQPage JSON-LD is not here: the page outputs one for all its FAQs together (faq/schema.ts).
 */
export function FAQ({ title, items }: FAQProps) {
  // In the editor an array with no rows comes as a row count (0), not a list.
  const list = (Array.isArray(items) ? items : []).filter((i) => i?.question)
  return (
    <section className="kb-faq">
      {title ? <h2 className="kb-faq__title">{title}</h2> : null}
      {list.length ? (
        list.map((item, i) => (
          <details className="kb-faq__item" key={i} open={i === 0}>
            <summary className="kb-faq__q">{item.question}</summary>
            {item.answer ? (
              <div className="kb-faq__a">
                {item.answer.split(/\n{2,}/).map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            ) : null}
          </details>
        ))
      ) : (
        <p className="kb-faq__empty">Add questions with “Edit”.</p>
      )}
    </section>
  )
}
