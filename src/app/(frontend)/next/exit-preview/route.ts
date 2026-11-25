import { cookies, draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { TEMPLATE_PREVIEW_COOKIE } from '@/lib/site/data'

/** Leaves preview mode (and any Reuse Template preview) and shows the published page. */
export async function GET(request: Request): Promise<Response> {
  const draft = await draftMode()
  draft.disable()
  ;(await cookies()).delete(TEMPLATE_PREVIEW_COOKIE)
  const back = new URL(request.url).searchParams.get('path')
  redirect(back && back.startsWith('/') && !back.startsWith('//') ? back : '/')
}
