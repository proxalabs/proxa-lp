import { getIndexable } from '@/lib/data/listing'
import { buildLlmsTxt } from '@/lib/llms'

// llms.txt: an always-current index of the site for AI crawlers and assistants. Every
// published post, case study, video and landing page is in it the moment it is published.
export const revalidate = 300

export async function GET() {
  return new Response(buildLlmsTxt(await getIndexable()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
