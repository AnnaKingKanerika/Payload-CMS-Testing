import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import React from 'react'

import { RichText } from '@/components/site/RichText'
import { getPayloadClient } from '@/lib/site/data'

import { LiveFormPreview, type PreviewForm } from './LiveFormPreview'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Form preview', robots: { index: false, follow: false } }

/**
 * A form as visitors see it, for the admin (All Forms → a form → Live Preview / Preview). It follows
 * the editor's changes before they are saved (LiveFormPreview). Submitting only checks the fields:
 * nothing is saved or emailed.
 */
export default async function FormPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayloadClient()
  const doc = (await payload.findByID({ collection: 'forms', id: Number(id), depth: 0, overrideAccess: true }).catch(() => null)) as PreviewForm | null
  if (!doc) notFound()
  // Only what the form shows: its email settings (addresses) are not sent to the browser.
  const form: PreviewForm = {
    id: doc.id,
    title: doc.title,
    fields: doc.fields,
    submitButtonLabel: doc.submitButtonLabel,
    confirmationMessage: doc.confirmationMessage,
    recaptcha: doc.recaptcha,
  }

  // Text blocks and the confirmation are drawn here (rich text); the live preview shows the saved
  // version of those, and everything else as typed.
  const messages: Record<string, React.ReactNode> = {}
  for (const f of form.fields ?? []) {
    const field = f as { id?: string; blockType: string; message?: unknown }
    if (field.blockType === 'message' && field.id) messages[field.id] = <RichText data={field.message as never} faqSchema={false} />
  }
  const confirmation = form.confirmationMessage ? <RichText data={form.confirmationMessage as never} faqSchema={false} /> : <p>Thank you! We have received your message.</p>

  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? ''
  const proto = h.get('x-forwarded-proto')?.split(',')[0] ?? (host.startsWith('localhost') ? 'http' : 'https')

  return (
    <section style={{ margin: '3rem auto', maxWidth: 760, padding: '0 1.25rem' }}>
      <p style={{ background: '#fff7e0', border: '1px solid #f0d58a', borderRadius: 6, fontSize: 14, margin: '0 0 1.5rem', padding: '0.6rem 0.9rem' }}>
        Preview of the form “{form.title}”. Changes show here as you type; Submit only checks the fields and sends nothing.
      </p>
      <LiveFormPreview confirmation={confirmation} initialData={form} messages={messages} serverURL={`${proto}://${host}`} />
    </section>
  )
}
