import type { Metadata } from 'next'

import { shareCardFor } from '@/content/shareCards'
import { isNewsCategory } from '@/lib/blog'
import { PAGE_DESCRIPTIONS, PAGE_TITLES } from '@/lib/pageMeta'
import { PAGE_PATHS } from '@/lib/routes'
import { buildMetadata } from '@/lib/seo'

import { getAuthors } from './authors'
import { getCaseStudies } from './caseStudies'
import { getCmsPages } from './pages'
import { getPosts } from './posts'
import { copyUpdated, getPageData } from './sitePages'
import { getVideos } from './videos'

// Everything public and indexable, in one place, for the sitemap, llms.txt and
// the feed. A document marked "hide from search engines" appears in none of them.

/** Fixed routes that are open to indexing, with the page key that owns each. */
export const INDEXABLE_FIXED: { path: string; pageId: string }[] = [
  { path: '/', pageId: 'home' },
  ...(['platform', 'advisory', 'literacy', 'insitex', 'content', 'proxalab', 'about', 'news', 'newsletter', 'contact'] as const).map(
    (pageId) => ({ path: (PAGE_PATHS as Record<string, string>)[pageId], pageId }),
  ),
]

/**
 * The pages that only list other content, with what each has to show. One with nothing in it
 * yet is kept from search engines (an empty page counts against the whole site); it opens up
 * by itself when its first item is published.
 */
async function getListings(): Promise<Record<string, { updatedAt: string }[]>> {
  const [posts, caseStudies, videos] = await Promise.all([getPosts(), getCaseStudies(), getVideos()])
  const listedPosts = posts.filter((p) => !p.noindex)
  return {
    '/blog': listedPosts,
    '/news': listedPosts.filter((p) => isNewsCategory(p.pillar)),
    '/case-studies': caseStudies.filter((c) => !c.noindex),
    '/videos': videos.filter((v) => !v.noindex),
  }
}

/** Title, description, share card and indexing rule of a listing page. */
export async function listingMetadata(pageId: 'blog' | 'newsHub' | 'caseStudies' | 'videos'): Promise<Metadata> {
  const path = PAGE_PATHS[pageId]
  return buildMetadata({
    title: PAGE_TITLES[pageId],
    description: PAGE_DESCRIPTIONS[pageId],
    path,
    image: shareCardFor(pageId),
    noindex: !(await getListings())[path].length,
  })
}

export type Listed = { path: string; title: string; description: string; updatedAt?: string; date?: string | null; image?: string }

type Fixed = { path: string; updatedAt?: string }

export async function getIndexable(): Promise<{ fixed: Fixed[]; authors: Fixed[]; posts: Listed[]; caseStudies: Listed[]; videos: Listed[]; pages: Listed[] }> {
  const [posts, caseStudies, videos, pages, authors, listings, fixed] = await Promise.all([
    getPosts(),
    getCaseStudies(),
    getVideos(),
    getCmsPages(),
    getAuthors(),
    getListings(),
    Promise.all(
      INDEXABLE_FIXED.map(async ({ path, pageId }) => {
        const { seo, updatedAt } = await getPageData(pageId)
        return seo.noindex ? null : { path, updatedAt: copyUpdated(pageId, updatedAt) }
      }),
    ),
  ])
  return {
    fixed: [
      ...fixed.filter((f) => f !== null),
      // A listing is as fresh as the newest thing on it.
      ...Object.entries(listings)
        .filter(([, items]) => items.length > 0)
        .map(([path, items]) => ({ path, updatedAt: items.map((i) => i.updatedAt).sort().at(-1) })),
    ],
    authors: authors.map((a) => ({ path: `/authors/${a.slug}`, updatedAt: [a.updatedAt, ...a.articles.map((p) => p.updatedAt)].sort().at(-1) })),
    posts: posts.filter((p) => !p.noindex).map((p) => ({ path: `/blog/${p.slug}`, title: p.title, description: p.description, updatedAt: p.updatedAt, date: p.isoDate, image: p.thumb })),
    caseStudies: caseStudies.filter((c) => !c.noindex).map((c) => ({ path: `/case-studies/${c.slug}`, title: c.title, description: c.summary, updatedAt: c.updatedAt, date: c.isoDate, image: c.heroImage })),
    videos: videos.filter((v) => !v.noindex).map((v) => ({ path: '/videos', title: v.title, description: v.description, date: v.isoDate })),
    pages: pages.filter((p) => !p.noindex).map((p) => ({ path: `/${p.slug}`, title: p.title, description: p.description, updatedAt: p.updatedAt })),
  }
}
