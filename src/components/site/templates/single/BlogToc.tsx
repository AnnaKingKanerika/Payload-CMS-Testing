'use client'

import React, { useEffect, useRef, useState } from 'react'

type Item = { id: string; text: string }

/**
 * "Table of Contents" of a blog post (Elementor TOC widget): the post's H2 headings. The heading
 * being read is highlighted and kept in view inside the box (which scrolls on its own).
 */
export function BlogToc({ items, title }: { items: Item[]; title: string }) {
  const [active, setActive] = useState<string | null>(null)
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const headings = items.map((i) => document.getElementById(i.id)).filter((h): h is HTMLElement => Boolean(h))
    if (!headings.length) return
    // The last heading above the top quarter of the screen is the section being read.
    const update = () => {
      const line = window.innerHeight * 0.25
      let current: string | null = null
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= line) current = h.id
        else break
      }
      setActive(current ?? headings[0].id)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [items])

  // Keep the highlighted entry visible in the box (without moving the page).
  useEffect(() => {
    const list = listRef.current
    const el = active ? list?.querySelector<HTMLElement>(`[data-id="${CSS.escape(active)}"]`) : null
    const body = list?.parentElement
    if (!el || !body) return
    const top = el.offsetTop - body.offsetTop
    if (top < body.scrollTop || top + el.offsetHeight > body.scrollTop + body.clientHeight) {
      body.scrollTo({ top: Math.max(0, top - 20), behavior: 'smooth' })
    }
  }, [active])

  if (!items.length) return null
  return (
    <nav aria-label={title} className="bp-toc">
      <p className="bp-toc__title">{title}</p>
      <div className="bp-toc__body">
        <ol className="bp-toc__list" ref={listRef}>
          {items.map((i) => (
            <li data-id={i.id} key={i.id}>
              <a aria-current={active === i.id ? 'location' : undefined} className={active === i.id ? 'is-active' : undefined} href={`#${i.id}`}>
                {i.text}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
