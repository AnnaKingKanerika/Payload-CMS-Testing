'use client'

import { useLivePreview } from '@payloadcms/live-preview-react'
import React from 'react'

import { type BuilderField, FormBuilderForm } from '@/components/site/FormBuilderForm'

export type PreviewForm = {
  id: number
  title: string
  fields?: (BuilderField & { id?: string; message?: unknown })[] | null
  submitButtonLabel?: string | null
  confirmationMessage?: unknown
  recaptcha?: boolean | null
}

/** Plain text of a rich text block that has not been saved yet. */
const textOf = (node: unknown): string => {
  const n = node as { text?: string; children?: unknown[]; type?: string }
  if (typeof n?.text === 'string') return n.text
  const inner = (n?.children ?? []).map(textOf).join('')
  return n?.type === 'paragraph' || n?.type === 'heading' ? `${inner}\n` : inner
}

/** The form, redrawn with each change the editor makes (Payload Live Preview). */
export function LiveFormPreview({
  initialData,
  serverURL,
  messages,
  confirmation,
}: {
  initialData: PreviewForm
  serverURL: string
  messages: Record<string, React.ReactNode>
  confirmation: React.ReactNode
}) {
  const { data } = useLivePreview<PreviewForm>({ initialData, serverURL, depth: 0 })
  const fields: BuilderField[] = (data.fields ?? []).map((f) => {
    if (f.blockType !== 'message') return f
    const saved = f.id ? messages[f.id] : undefined
    const root = (f.message as { root?: unknown } | undefined)?.root
    return { ...f, html: saved ?? <p style={{ whiteSpace: 'pre-line' }}>{textOf(root).trim()}</p> }
  })
  return (
    <div className="fb-block">
      <FormBuilderForm
        confirmation={confirmation}
        fields={fields}
        formId={data.id}
        formName={data.title}
        preview
        recaptcha={data.recaptcha !== false}
        redirectTo={null}
        submitLabel={data.submitButtonLabel || 'Submit'}
      />
    </div>
  )
}
