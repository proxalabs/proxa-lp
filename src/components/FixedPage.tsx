import type { ComponentType } from 'react'

import FaqSection from '@/components/sections/FaqSection'
import JsonLd from '@/components/JsonLd'
import { faqsFor } from '@/content/faqs'
import { shareCardFor } from '@/content/shareCards'
import { copyUpdated, getPageData } from '@/lib/data/sitePages'
import { buildBreadcrumbLd, buildFaqLd, buildPageLd } from '@/lib/jsonLd'
import { PAGE_DESCRIPTIONS, PAGE_TITLES } from '@/lib/pageMeta'
import { PAGE_PATHS } from '@/lib/routes'
import { SITE_URL } from '@/lib/site'

type Props = {
  pageId: string
  View: ComponentType<{ content: Record<string, string> }>
}

const titles = PAGE_TITLES as Record<string, string>
const descriptions = PAGE_DESCRIPTIONS as Record<string, string>
const paths = PAGE_PATHS as Record<string, string>

// "AI Platform · Forge, Cue, Stage & Trace · Proxa Labs" → "AI Platform"
const shortName = (title: string) => title.split(' · ')[0]

/**
 * Renders one of the fixed marketing pages with its resolved copy, its questions and
 * answers (content/faqs.js) and its structured data.
 */
export default async function FixedPage({ pageId, View }: Props) {
  const { content, seo, updatedAt } = await getPageData(pageId)
  const path = paths[pageId] || '/'
  const url = SITE_URL + path
  const name = shortName(seo.title?.trim() || titles[pageId] || '')
  const description = seo.description?.trim() || descriptions[pageId]
  const image = seo.image || shareCardFor(pageId) || undefined
  const faqs = faqsFor(pageId)

  return (
    <>
      <JsonLd data={buildPageLd(pageId, { name, description, url, image, updatedAt: copyUpdated(pageId, updatedAt) })} />
      {pageId !== 'home' && <JsonLd data={buildBreadcrumbLd([{ name: 'Home', url: `${SITE_URL}/` }, { name, url }])} />}
      <JsonLd data={buildFaqLd(faqs.map((f) => ({ q: f.question, a: f.answer })))} />
      <View content={content} />
      {faqs.length > 0 && <FaqSection heading="Frequently asked questions" items={faqs} />}
    </>
  )
}
