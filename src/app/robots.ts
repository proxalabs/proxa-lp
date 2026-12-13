import type { MetadataRoute } from 'next'

import { SITE_URL } from '@/lib/site'

// Uploaded images live under /api/media and must stay crawlable; the rest of /api, the CMS
// and the preview routes are not for crawlers.
const RULES = { allow: ['/', '/api/media/'], disallow: ['/admin', '/api/', '/next/'] }

// AI assistants, named so that it is clear they are welcome: the site wants to be found,
// quoted and known by them. They may read what every other crawler may. Each company runs
// one crawler per job, and only the search and visit ones decide whether a page can be
// quoted in an answer; blocking a training one would not hide the site from that assistant.
const AI_CRAWLERS = [
  // Search: build the index that answers link to.
  'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Applebot', 'DuckAssistBot',
  // Visits: open a page because a person asked about it.
  'ChatGPT-User', 'Claude-User', 'Perplexity-User', 'MistralAI-User', 'meta-externalfetcher',
  // Training: what the model knows about the company without looking it up.
  'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'Amazonbot', 'CCBot',
]

export default function robots(): MetadataRoute.Robots {
  return {
    // A crawler that finds its own name ignores the "*" group, so both carry the same rules.
    rules: [
      { userAgent: '*', ...RULES },
      { userAgent: AI_CRAWLERS, ...RULES },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
