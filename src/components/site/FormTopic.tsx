'use client'

import { useEffect } from 'react'

import { formTopicMessage } from '@/lib/forms/formTopic'

const MESSAGE_FIELD = /message|quer|comment|help|detail/i

/**
 * The page's form topic (Pages → Form topic). Marks the page with it (Form Builder forms read it for
 * {{form_topic}}) and fills the empty message box of the page's other forms (Elementor forms, the
 * Get Started and request forms), also in popups opened later, with "I need help with … solutions.".
 * A box that already has text, or that the visitor emptied, is left alone.
 */
export function FormTopic({ topic }: { topic: string }) {
  useEffect(() => {
    const text = formTopicMessage(topic)
    const fill = () => {
      document.querySelectorAll<HTMLTextAreaElement>('form:not(.fb-form) textarea').forEach((t) => {
        if (t.dataset.kcTopic || !MESSAGE_FIELD.test(t.name) || t.defaultValue.trim() || t.value.trim()) return
        t.dataset.kcTopic = '1'
        // Also the value a form returns to after sending (form.reset()).
        t.defaultValue = text
        t.value = text
      })
    }
    fill()
    let frame = 0
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fill)
    })
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [topic])
  return <span data-form-topic={topic} hidden />
}

/** The form topic of the page shown (set by <FormTopic>), or null. Browser only. */
export const pageFormTopic = () => document.querySelector('[data-form-topic]')?.getAttribute('data-form-topic') || null
