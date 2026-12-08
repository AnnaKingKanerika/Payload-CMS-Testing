import { getSeoSettings } from '@/lib/site/data'
import { llmsBody } from '@/lib/site/llms'

/**
 * /llms.txt: a plain-text guide to the site for AI assistants (llmstxt.org), edited in
 * Plugins → SEO Settings → llms.txt. Served even when search engines are discouraged: robots.txt
 * and the pages' noindex decide what is crawled.
 */
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  const { llmsTxt } = await getSeoSettings()
  return new Response(llmsBody(llmsTxt), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' } })
}
